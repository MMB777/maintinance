// إرسال الإشعارات بعد كل تغيير على البلاغ (يستدعيها التطبيق بعد نجاح العملية).
// ترسل فقط أحداث السجل التي لم يُشعَر بها بعد، فلا يتكرر الإشعار مهما تكرر الاستدعاء.
import { adminClient, callerId, cors, json } from '../_shared/common.ts';

type Admin = ReturnType<typeof adminClient>;
type Ev = { type: string; byName?: string; note?: string };
const CATEGORY: Record<string, string> = { ac: 'تكييف', electric: 'كهرباء', plumbing: 'سباكة', other: 'صيانة عامة' };

// ───────── رمز Google للإشعارات (من ملف حساب الخدمة في Firebase) ─────────

const b64url = (data: ArrayBuffer | string) =>
  btoa(typeof data === 'string' ? data : String.fromCharCode(...new Uint8Array(data)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

let cached: { token: string; exp: number } | null = null;

async function googleToken(sa: { client_email: string; private_key: string }): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${header}.${claim}`));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${header}.${claim}.${b64url(sig)}`,
  });
  const data = await res.json();
  cached = { token: data.access_token, exp: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return cached.token;
}

/** إرسال إشعار لقائمة أجهزة، مع حذف الرموز المنتهية */
async function push(admin: Admin, table: 'profiles' | 'customers', key: string, ids: string[], title: string, body: string, data: Record<string, string>) {
  const raw = Deno.env.get('FCM_SERVICE_ACCOUNT');
  if (!raw || !ids.length) return;
  const sa = JSON.parse(raw);
  const { data: rows } = await admin.from(table).select(`${key}, fcm_tokens`).in(key, ids);
  const token = await googleToken(sa);
  for (const row of (rows ?? []) as unknown as Record<string, unknown>[]) {
    for (const t of (row.fcm_tokens as string[]) ?? []) {
      const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { token: t, notification: { title, body }, data, android: { priority: 'HIGH' } } }),
      });
      if (res.status === 404 || res.status === 400) {
        const tokens = ((row.fcm_tokens as string[]) ?? []).filter((x) => x !== t);
        await admin.from(table).update({ fcm_tokens: tokens }).eq(key, row[key] as string);
      }
    }
  }
}

async function supervisors(admin: Admin): Promise<string[]> {
  const { data } = await admin.from('profiles').select('id').in('role', ['supervisor', 'admin']).eq('active', true);
  return (data ?? []).map((r) => r.id as string);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const admin = adminClient();
    if (!(await callerId(admin, req))) return json({ error: 'يجب تسجيل الدخول' }, 401);
    const { orderId } = (await req.json()) as { orderId?: string };
    const { data: o } = await admin.from('work_orders').select('*').eq('id', orderId ?? '').maybeSingle();
    if (!o) return json({ ok: true });

    const timeline = (o.timeline as Ev[]) ?? [];
    const pending = timeline.slice(o.notified_count as number);
    if (!pending.length) return json({ ok: true });
    // حجز الأحداث حتى لا يرسلها استدعاء آخر في الوقت نفسه
    const { data: claimed } = await admin.from('work_orders')
      .update({ notified_count: timeline.length }).eq('id', o.id).eq('notified_count', o.notified_count).select('id');
    if (!claimed?.length) return json({ ok: true });

    const data = { orderId: o.id as string };
    const sup = o.supervisor_id ? [o.supervisor_id as string] : await supervisors(admin);
    for (const ev of pending) {
      if (ev.type === 'created' && o.source === 'app') {
        await push(admin, 'profiles', 'id', await supervisors(admin),
          `${o.priority === 'urgent' ? 'بلاغ طارئ' : 'بلاغ جديد'} ${o.number}`, `${CATEGORY[o.category as string]} — ${o.customer_name}`, data);
      } else if (ev.type === 'dispatched' && o.technician_id) {
        await push(admin, 'profiles', 'id', [o.technician_id as string], 'مهمة جديدة', `${o.number} — بانتظار ردك`, data);
      } else if (ev.type === 'accepted') {
        await push(admin, 'profiles', 'id', sup, `قبِل ${ev.byName ?? 'الفني'} المهمة`, o.number as string, data);
        if (o.notify_customer) {
          await push(admin, 'customers', 'phone', [o.customer_phone as string], 'تم تعيين فني لبلاغك',
            `الفني ${ev.byName ?? ''} قبِل بلاغك ${o.number} وسيتواصل معك`, data);
        }
      } else if (ev.type === 'declined' || ev.type === 'expired') {
        await push(admin, 'profiles', 'id', sup,
          ev.type === 'declined' ? `اعتذر ${ev.byName ?? 'الفني'} عن المهمة` : 'انتهت مهلة القبول', `${o.number} بانتظار توجيه فني آخر`, data);
      }
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'حدث خطأ' }, 400);
  }
});
