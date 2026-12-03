// إدارة حسابات الموظفين (للمدير فقط) + التهيئة الأولى من GitHub Actions
import { adminClient, callerId, cors, json } from '../_shared/common.ts';

const STAFF_DOMAIN = 'staff.local';
const ROLES = ['technician', 'supervisor', 'admin'];
const CATEGORIES = ['ac', 'electric', 'plumbing', 'other'];
const email = (empId: string) => `${empId.trim().toLowerCase()}@${STAFF_DOMAIN}`;

function normPhone(input: unknown): string {
  const d = String(input ?? '').replace(/\D/g, '').replace(/^(00966|966|0)/, '');
  if (!/^5\d{8}$/.test(d)) throw new Error('رقم الجوال غير صحيح، مثال: 0512345678');
  return '+966' + d;
}

function parseStaff(b: Record<string, unknown>) {
  const empId = String(b.empId ?? '').trim().toUpperCase();
  if (!/^[A-Z0-9-]{2,30}$/.test(empId)) throw new Error('الرقم الوظيفي: حروف إنجليزية وأرقام وشرطة فقط، مثل T-1024');
  const name = String(b.name ?? '').trim();
  if (name.length < 2 || name.length > 100) throw new Error('أدخل الاسم');
  const role = String(b.role ?? '');
  if (!ROLES.includes(role)) throw new Error('اختر الدور');
  const password = String(b.password ?? '');
  if (password.length < 8) throw new Error('كلمة المرور 8 أحرف على الأقل');
  const specialties = role === 'technician' && Array.isArray(b.specialties)
    ? (b.specialties as string[]).filter((c) => CATEGORIES.includes(c)) : [];
  return { empId, name, role, password, specialties, phone: normPhone(b.phone) };
}

async function createStaff(admin: ReturnType<typeof adminClient>, b: Record<string, unknown>) {
  const s = parseStaff(b);
  const { data: dup } = await admin.from('profiles').select('id').eq('emp_id', s.empId).maybeSingle();
  if (dup) throw new Error('هذا الرقم الوظيفي مستخدم');
  const { data, error } = await admin.auth.admin.createUser({
    email: email(s.empId), password: s.password, email_confirm: true, user_metadata: { name: s.name },
  });
  if (error || !data.user) throw new Error(error?.message?.includes('already') ? 'هذا الرقم الوظيفي مستخدم' : 'تعذر إنشاء الحساب');
  const { error: pErr } = await admin.from('profiles').insert({
    id: data.user.id, emp_id: s.empId, name: s.name, phone: s.phone, role: s.role, specialties: s.specialties,
    availability: s.role === 'technician' ? 'available' : 'off',
  });
  if (pErr) {
    await admin.auth.admin.deleteUser(data.user.id);
    throw new Error('تعذر حفظ بيانات الموظف');
  }
  return data.user.id;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const admin = adminClient();
    const b = (await req.json()) as Record<string, unknown>;

    // التهيئة الأولى: حساب المدير وحسابات تجريبية (من GitHub Actions برمز الإعداد)
    if (b.action === 'bootstrap') {
      const code = Deno.env.get('SETUP_CODE') ?? '';
      if (!code || req.headers.get('x-setup-code') !== code) return json({ error: 'رمز الإعداد غير صحيح' }, 403);
      const created: string[] = [];
      for (const s of (b.staff as Record<string, unknown>[]) ?? []) {
        const { data: exists } = await admin.from('profiles').select('id').eq('emp_id', String(s.empId).toUpperCase()).maybeSingle();
        if (exists) continue;
        await createStaff(admin, { ...s, password: b.password });
        created.push(String(s.empId));
      }
      return json({ ok: true, created });
    }

    const uid = await callerId(admin, req);
    if (!uid) return json({ error: 'يجب تسجيل الدخول' }, 401);
    const { data: me } = await admin.from('profiles').select('role, active').eq('id', uid).maybeSingle();
    if (!me || me.role !== 'admin' || !me.active) return json({ error: 'ليست لديك صلاحية لهذا الإجراء' }, 403);

    if (b.action === 'create') {
      return json({ ok: true, uid: await createStaff(admin, b) });
    }

    if (b.action === 'update') {
      const id = String(b.uid ?? '');
      const { data: cur } = await admin.from('profiles').select('*').eq('id', id).maybeSingle();
      if (!cur) throw new Error('الموظف غير موجود');
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (b.name !== undefined) {
        const n = String(b.name).trim();
        if (n.length < 2) throw new Error('أدخل الاسم');
        patch.name = n;
      }
      if (b.phone !== undefined) patch.phone = normPhone(b.phone);
      if (b.role !== undefined) {
        if (!ROLES.includes(String(b.role))) throw new Error('اختر الدور');
        if (id === uid && b.role !== 'admin') throw new Error('لا يمكنك إزالة صلاحية المدير عن نفسك');
        patch.role = b.role;
        if (b.role !== 'technician') patch.specialties = [];
      }
      if (b.specialties !== undefined && (patch.role ?? cur.role) === 'technician') {
        patch.specialties = (b.specialties as string[]).filter((c) => CATEGORIES.includes(c));
      }
      const authPatch: Record<string, unknown> = {};
      if (b.active !== undefined) {
        if (id === uid && b.active !== true) throw new Error('لا يمكنك إيقاف حسابك');
        patch.active = b.active === true;
        if (!patch.active) patch.availability = 'off';
        authPatch.ban_duration = patch.active ? 'none' : '876000h';
      }
      if (b.password) {
        if (String(b.password).length < 8) throw new Error('كلمة المرور 8 أحرف على الأقل');
        authPatch.password = String(b.password);
      }
      if (Object.keys(authPatch).length) {
        const { error } = await admin.auth.admin.updateUserById(id, authPatch);
        if (error) throw new Error('تعذر تحديث الحساب');
      }
      const { error } = await admin.from('profiles').update(patch).eq('id', id);
      if (error) throw new Error('تعذر حفظ التعديلات');
      return json({ ok: true });
    }

    return json({ error: 'إجراء غير معروف' }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'حدث خطأ' }, 400);
  }
});
