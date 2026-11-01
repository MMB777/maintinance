/**
 * دوال الخادم — المرحلة الأولى
 * كل تغيير على البلاغات يمر من هنا حتى تبقى الأرقام التسلسلية والحالات وسجل المراحل صحيحة.
 */
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue, Timestamp, DocumentReference } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { setGlobalOptions } from 'firebase-functions/v2';
import { onCall, HttpsError, CallableRequest } from 'firebase-functions/v2/https';
import { logger } from 'firebase-functions';

// يجب أن تطابق المنطقة ما في تطبيق الجوال ولوحة الإدارة (FUNCTIONS_REGION)
export const REGION = 'me-central2';
setGlobalOptions({ region: REGION, maxInstances: 10 });

initializeApp();
const db = getFirestore();

export const STAFF_EMAIL_DOMAIN = 'staff.local';
const STAFF_ROLES = ['technician', 'supervisor', 'admin'] as const;
type StaffRole = (typeof STAFF_ROLES)[number];
type Role = StaffRole | 'customer';
const CATEGORIES = ['ac', 'electric', 'plumbing', 'other'] as const;
const CATEGORY_LABEL: Record<string, string> = { ac: 'تكييف', electric: 'كهرباء', plumbing: 'سباكة', other: 'صيانة عامة' };
const PREFERRED = ['asap', 'today_evening', 'tomorrow_morning', 'tomorrow_evening'] as const;

// ───────────── أدوات مساعدة ─────────────

function uidOf(req: CallableRequest): string {
  if (!req.auth) throw new HttpsError('unauthenticated', 'يجب تسجيل الدخول أولًا');
  return req.auth.uid;
}

function roleOf(req: CallableRequest): Role {
  uidOf(req);
  const r = req.auth!.token.role;
  return (STAFF_ROLES as readonly string[]).includes(r) ? (r as StaffRole) : 'customer';
}

function requireRole(req: CallableRequest, roles: Role[]): Role {
  const r = roleOf(req);
  if (!roles.includes(r)) throw new HttpsError('permission-denied', 'ليست لديك صلاحية لهذا الإجراء');
  return r;
}

function text(v: unknown, max: number, label: string, required = true): string {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw new HttpsError('invalid-argument', `الحقل «${label}» مطلوب`);
  if (s.length > max) throw new HttpsError('invalid-argument', `الحقل «${label}» أطول من المسموح`);
  return s;
}

function num(v: unknown): number | null {
  const n = typeof v === 'number' ? v : Number.NaN;
  return Number.isFinite(n) ? n : null;
}

/** يحول أي صيغة رقم سعودي إلى +9665XXXXXXXX */
export function normPhone(input: unknown): string {
  const digits = String(input ?? '').replace(/[^\d+]/g, '');
  const m = digits.match(/^(?:\+?966|00966|0)?(5\d{8})$/);
  if (!m) throw new HttpsError('invalid-argument', 'رقم الجوال غير صحيح، مثال: 0512345678');
  return '+966' + m[1];
}

function riyadhYear(): number {
  return new Date(Date.now() + 3 * 3600 * 1000).getUTCFullYear();
}

async function staffName(uid: string): Promise<string> {
  const s = await db.doc(`staff/${uid}`).get();
  return (s.get('name') as string) ?? '';
}

function event(type: string, by: string, byName: string, note = '') {
  return { type, at: Timestamp.now(), by, byName, note };
}

// ───────────── الإشعارات ─────────────

async function sendTo(refs: DocumentReference[], title: string, body: string, data: Record<string, string>) {
  try {
    if (!refs.length) return;
    const snaps = await db.getAll(...refs);
    const owners: { ref: DocumentReference; token: string }[] = [];
    for (const s of snaps) {
      const tokens = (s.get('fcmTokens') as string[] | undefined) ?? [];
      for (const t of tokens) owners.push({ ref: s.ref, token: t });
    }
    if (!owners.length) return;
    const res = await getMessaging().sendEachForMulticast({
      tokens: owners.map((o) => o.token),
      notification: { title, body },
      data,
      android: { priority: 'high', notification: { sound: 'default' } },
    });
    const dead = res.responses
      .map((r, i) => {
        const code = r.error?.code ?? '';
        return !r.success &&
          (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token')
          ? owners[i]
          : null;
      })
      .filter((o): o is { ref: DocumentReference; token: string } => o !== null);
    await Promise.all(dead.map((o) => o.ref.update({ fcmTokens: FieldValue.arrayRemove(o.token) })));
  } catch (e) {
    logger.warn('notification failed', e);
  }
}

async function supervisorRefs(): Promise<DocumentReference[]> {
  const q = await db.collection('staff').where('role', 'in', ['supervisor', 'admin']).get();
  return q.docs.filter((d) => d.get('active') === true).map((d) => d.ref);
}

// ───────────── البلاغات ─────────────

/** تقديم بلاغ: من العميل في تطبيقه، أو من المشرف كبلاغ هاتفي نيابة عن العميل */
export const submitReport = onCall(async (req) => {
  const uid = uidOf(req);
  const role = roleOf(req);
  const d = (req.data ?? {}) as Record<string, any>;

  if (!(CATEGORIES as readonly string[]).includes(d.category)) {
    throw new HttpsError('invalid-argument', 'اختر نوع الخدمة');
  }
  const description = text(d.description, 1000, 'وصف المشكلة');
  const priority = d.priority === 'urgent' ? 'urgent' : 'normal';
  const preferredTime = (PREFERRED as readonly string[]).includes(d.preferredTime) ? d.preferredTime : 'asap';
  const loc = (d.location ?? {}) as Record<string, unknown>;
  const location = { text: text(loc.text, 300, 'العنوان'), lat: num(loc.lat), lng: num(loc.lng) };
  const photos = (Array.isArray(d.photos) ? d.photos : [])
    .filter((p: any) => p && typeof p.url === 'string' && typeof p.path === 'string' && p.path.startsWith(`uploads/${uid}/`))
    .slice(0, 6)
    .map((p: any) => ({ url: p.url as string, path: p.path as string }));

  let phone: string;
  let customerName: string;
  let actorName: string;
  let source: 'app' | 'phone';

  if (role === 'customer') {
    phone = (req.auth!.token.phone_number as string) ?? '';
    if (!phone) throw new HttpsError('failed-precondition', 'سجّل الدخول برقم الجوال');
    const cRef = db.doc(`customers/${phone}`);
    const c = await cRef.get();
    customerName = (c.get('name') as string) || text(d.customerName, 100, 'الاسم', false) || 'عميل';
    if (!c.exists) {
      await cRef.set({
        phone, name: customerName, type: 'individual', addresses: [], fcmTokens: [], source: 'app',
        createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      });
    }
    actorName = customerName;
    source = 'app';
  } else if (role === 'supervisor' || role === 'admin') {
    const cust = (d.customer ?? {}) as Record<string, unknown>;
    phone = normPhone(cust.phone);
    customerName = text(cust.name, 100, 'اسم العميل');
    const cRef = db.doc(`customers/${phone}`);
    const c = await cRef.get();
    if (c.exists) {
      await cRef.update({ name: customerName, updatedAt: FieldValue.serverTimestamp() });
    } else {
      await cRef.set({
        phone, name: customerName, type: 'individual', addresses: [], fcmTokens: [], source: 'phone',
        createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      });
    }
    actorName = await staffName(uid);
    source = 'phone';
  } else {
    throw new HttpsError('permission-denied', 'الفني لا يقدّم بلاغات من حسابه');
  }

  const ref = db.collection('workOrders').doc();
  const number = await db.runTransaction(async (tx) => {
    const counterRef = db.doc('counters/workOrders');
    const counter = await tx.get(counterRef);
    const year = riyadhYear();
    const seq = counter.exists && counter.get('year') === year ? (counter.get('seq') as number) + 1 : 1;
    const no = `WO-${year}-${String(seq).padStart(4, '0')}`;
    tx.set(counterRef, { year, seq });
    tx.set(ref, {
      number: no,
      seq,
      source,
      category: d.category,
      description,
      priority,
      preferredTime,
      location,
      photos,
      customerPhone: phone,
      customerName,
      status: 'pending_dispatch',
      technicianId: null,
      technicianName: null,
      technicianPhone: null,
      supervisorId: null,
      supervisorName: null,
      acceptDeadline: null,
      notifyCustomer: true,
      declineHistory: [],
      timeline: [event('created', uid, actorName, source === 'phone' ? 'بلاغ هاتفي' : 'من تطبيق العميل')],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return no;
  });

  if (source === 'app') {
    await sendTo(
      await supervisorRefs(),
      `${priority === 'urgent' ? 'بلاغ طارئ' : 'بلاغ جديد'} ${number}`,
      `${CATEGORY_LABEL[d.category]} — ${customerName}`,
      { orderId: ref.id, kind: 'new_report' },
    );
  }
  return { id: ref.id, number };
});

/** توجيه البلاغ لفني (أو إعادة توجيهه) — للمشرف والإدارة */
export const dispatchOrder = onCall(async (req) => {
  const uid = uidOf(req);
  requireRole(req, ['supervisor', 'admin']);
  const orderId = text(req.data?.orderId, 64, 'رقم البلاغ');
  const technicianId = text(req.data?.technicianId, 128, 'الفني');
  const minutes = Math.min(120, Math.max(2, Math.round(Number(req.data?.acceptMinutes) || 10)));
  const notifyCustomer = req.data?.notifyCustomer !== false;

  const [tech, sup] = await db.getAll(db.doc(`staff/${technicianId}`), db.doc(`staff/${uid}`));
  if (!tech.exists || tech.get('role') !== 'technician' || tech.get('active') !== true) {
    throw new HttpsError('failed-precondition', 'الفني غير متاح');
  }
  const techName = tech.get('name') as string;
  const supName = (sup.get('name') as string) ?? '';
  const oRef = db.doc(`workOrders/${orderId}`);

  const number = await db.runTransaction(async (tx) => {
    const o = await tx.get(oRef);
    if (!o.exists) throw new HttpsError('not-found', 'البلاغ غير موجود');
    const status = o.get('status');
    if (status !== 'pending_dispatch' && status !== 'awaiting_acceptance') {
      throw new HttpsError('failed-precondition', 'لا يمكن توجيه هذا البلاغ في حالته الحالية');
    }
    let note = `إلى ${techName}`;
    if (status === 'awaiting_acceptance') {
      const expired = (o.get('acceptDeadline') as Timestamp | null)?.toMillis() ?? 0;
      note += expired < Date.now() ? ' — بعد انتهاء مهلة الفني السابق' : ' — إعادة توجيه';
    }
    tx.update(oRef, {
      status: 'awaiting_acceptance',
      technicianId,
      technicianName: techName,
      technicianPhone: null,
      supervisorId: uid,
      supervisorName: supName,
      acceptDeadline: Timestamp.fromMillis(Date.now() + minutes * 60_000),
      notifyCustomer,
      timeline: FieldValue.arrayUnion(event('dispatched', uid, supName, note)),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return o.get('number') as string;
  });

  const unit = minutes >= 3 && minutes <= 10 ? 'دقائق' : 'دقيقة';
  await sendTo([tech.ref], 'مهمة جديدة', `${number} — مهلة الرد ${minutes} ${unit}`, { orderId, kind: 'dispatched' });
  return { ok: true };
});

/** رد الفني على المهمة: قبول أو اعتذار */
export const respondToOrder = onCall(async (req) => {
  const uid = uidOf(req);
  requireRole(req, ['technician']);
  const orderId = text(req.data?.orderId, 64, 'رقم البلاغ');
  const accept = req.data?.accept === true;
  const reason = text(req.data?.reason, 200, 'السبب', false);
  const oRef = db.doc(`workOrders/${orderId}`);
  const techRef = db.doc(`staff/${uid}`);

  const result = await db.runTransaction(async (tx) => {
    const [o, me] = await Promise.all([tx.get(oRef), tx.get(techRef)]);
    if (!o.exists || o.get('technicianId') !== uid) {
      throw new HttpsError('permission-denied', 'هذه المهمة ليست موجهة إليك');
    }
    if (o.get('status') !== 'awaiting_acceptance') {
      throw new HttpsError('failed-precondition', 'تم الرد على هذه المهمة مسبقًا أو أعاد المشرف توجيهها');
    }
    const name = (me.get('name') as string) ?? '';
    const info = {
      number: o.get('number') as string,
      supervisorId: o.get('supervisorId') as string | null,
      customerPhone: o.get('customerPhone') as string,
      notifyCustomer: o.get('notifyCustomer') !== false,
      name,
    };
    const deadline = (o.get('acceptDeadline') as Timestamp | null)?.toMillis() ?? 0;
    const back = {
      status: 'pending_dispatch',
      technicianId: null,
      technicianName: null,
      technicianPhone: null,
      acceptDeadline: null,
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (deadline < Date.now()) {
      tx.update(oRef, {
        ...back,
        declineHistory: FieldValue.arrayUnion({ technicianId: uid, name, reason: 'انتهت مهلة القبول', at: Timestamp.now() }),
        timeline: FieldValue.arrayUnion(event('expired', uid, name)),
      });
      return { outcome: 'expired' as const, ...info };
    }
    if (accept) {
      tx.update(oRef, {
        status: 'accepted',
        technicianPhone: (me.get('phone') as string) ?? null,
        acceptedAt: Timestamp.now(),
        timeline: FieldValue.arrayUnion(event('accepted', uid, name)),
        updatedAt: FieldValue.serverTimestamp(),
      });
      tx.update(techRef, { availability: 'busy', updatedAt: FieldValue.serverTimestamp() });
      return { outcome: 'accepted' as const, ...info };
    }
    tx.update(oRef, {
      ...back,
      declineHistory: FieldValue.arrayUnion({ technicianId: uid, name, reason: reason || 'بدون سبب', at: Timestamp.now() }),
      timeline: FieldValue.arrayUnion(event('declined', uid, name, reason)),
    });
    return { outcome: 'declined' as const, ...info };
  });

  const supRefs = result.supervisorId ? [db.doc(`staff/${result.supervisorId}`)] : await supervisorRefs();
  const data = { orderId, kind: result.outcome };
  if (result.outcome === 'accepted') {
    await sendTo(supRefs, `قبِل ${result.name} المهمة`, result.number, data);
    if (result.notifyCustomer) {
      await sendTo(
        [db.doc(`customers/${result.customerPhone}`)],
        'تم تعيين فني لبلاغك',
        `الفني ${result.name} قبِل بلاغك ${result.number} وسيتواصل معك`,
        data,
      );
    }
    return { outcome: 'accepted' };
  }
  if (result.outcome === 'declined') {
    await sendTo(supRefs, `اعتذر ${result.name} عن المهمة`, `${result.number} بانتظار توجيه فني آخر`, data);
    return { outcome: 'declined' };
  }
  await sendTo(supRefs, 'انتهت مهلة القبول', `${result.number} بانتظار توجيه فني آخر`, data);
  throw new HttpsError('deadline-exceeded', 'انتهت مهلة القبول، وأُعيد البلاغ للمشرف');
});

// ───────────── الموظفون (للإدارة) ─────────────

function staffEmail(empId: string) {
  return `${empId.toLowerCase()}@${STAFF_EMAIL_DOMAIN}`;
}

function parseSpecialties(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x) => (CATEGORIES as readonly string[]).includes(x)) : [];
}

function parseRole(v: unknown): StaffRole {
  if (!(STAFF_ROLES as readonly string[]).includes(v as string)) throw new HttpsError('invalid-argument', 'اختر الدور');
  return v as StaffRole;
}

function parsePassword(v: unknown): string {
  const p = typeof v === 'string' ? v : '';
  if (p.length < 8) throw new HttpsError('invalid-argument', 'كلمة المرور 8 أحرف على الأقل');
  return p;
}

export const createStaff = onCall(async (req) => {
  requireRole(req, ['admin']);
  const empId = text(req.data?.empId, 30, 'الرقم الوظيفي').toUpperCase();
  if (!/^[A-Z0-9-]{2,30}$/.test(empId)) {
    throw new HttpsError('invalid-argument', 'الرقم الوظيفي: حروف إنجليزية وأرقام وشرطة فقط، مثل T-1024');
  }
  const name = text(req.data?.name, 100, 'الاسم');
  const phone = normPhone(req.data?.phone);
  const role = parseRole(req.data?.role);
  const password = parsePassword(req.data?.password);
  const specialties = role === 'technician' ? parseSpecialties(req.data?.specialties) : [];

  const dup = await db.collection('staff').where('empId', '==', empId).limit(1).get();
  if (!dup.empty) throw new HttpsError('already-exists', 'هذا الرقم الوظيفي مستخدم');

  let user;
  try {
    user = await getAuth().createUser({ email: staffEmail(empId), password, displayName: name });
  } catch (e: any) {
    if (e?.code === 'auth/email-already-exists') throw new HttpsError('already-exists', 'هذا الرقم الوظيفي مستخدم');
    throw new HttpsError('internal', 'تعذر إنشاء الحساب');
  }
  await getAuth().setCustomUserClaims(user.uid, { role });
  await db.doc(`staff/${user.uid}`).set({
    empId, name, phone, role, specialties,
    active: true,
    availability: role === 'technician' ? 'available' : 'off',
    rating: null,
    fcmTokens: [],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { uid: user.uid };
});

export const updateStaff = onCall(async (req) => {
  const me = uidOf(req);
  requireRole(req, ['admin']);
  const uid = text(req.data?.uid, 128, 'الموظف');
  const ref = db.doc(`staff/${uid}`);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError('not-found', 'الموظف غير موجود');

  const patch: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() };
  const authPatch: Record<string, unknown> = {};
  if (req.data?.name !== undefined) authPatch.displayName = patch.name = text(req.data.name, 100, 'الاسم');
  if (req.data?.phone !== undefined) patch.phone = normPhone(req.data.phone);
  if (req.data?.specialties !== undefined) patch.specialties = parseSpecialties(req.data.specialties);
  let roleChanged = false;
  if (req.data?.role !== undefined) {
    const role = parseRole(req.data.role);
    if (uid === me && role !== 'admin') throw new HttpsError('failed-precondition', 'لا يمكنك إزالة صلاحية المدير عن نفسك');
    if (role !== snap.get('role')) {
      roleChanged = true;
      patch.role = role;
      if (role !== 'technician') patch.specialties = [];
      await getAuth().setCustomUserClaims(uid, { role });
    }
  }
  if (req.data?.active !== undefined) {
    const active = req.data.active === true;
    if (uid === me && !active) throw new HttpsError('failed-precondition', 'لا يمكنك إيقاف حسابك');
    patch.active = active;
    authPatch.disabled = !active;
    if (!active) patch.availability = 'off';
  }
  if (req.data?.password) authPatch.password = parsePassword(req.data.password);

  if (Object.keys(authPatch).length) await getAuth().updateUser(uid, authPatch);
  if (roleChanged || (patch.active === false && snap.get('active') !== false)) await getAuth().revokeRefreshTokens(uid);
  await ref.update(patch);
  return { ok: true };
});

// ───────────── حساب العميل ─────────────

/** حذف حساب العميل (شرط من Google Play). البلاغات والفواتير تبقى لأنها سجلات نظامية. */
export const deleteMyAccount = onCall(async (req) => {
  const uid = uidOf(req);
  requireRole(req, ['customer']);
  const phone = req.auth!.token.phone_number as string | undefined;
  if (phone) await db.doc(`customers/${phone}`).delete();
  await getAuth().deleteUser(uid);
  return { ok: true };
});
