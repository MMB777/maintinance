// تحميل البيانات الأولية: إعدادات الشركة، الخدمات، حساب المدير، وحسابات موظفين تجريبية.
// التشغيل: SEED_PASSWORD=... node scripts/seed.mjs  (مع GOOGLE_APPLICATION_CREDENTIALS)
// آمن للتكرار: لا يكرر الحسابات الموجودة، ولا يستبدل إعدادات الشركة إذا كانت محفوظة.
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const password = process.env.SEED_PASSWORD ?? '';
if (password.length < 8) {
  console.error('SEED_PASSWORD مطلوبة (8 أحرف على الأقل)');
  process.exit(1);
}

initializeApp();
const db = getFirestore();
const auth = getAuth();
const DOMAIN = 'staff.local';

const company = {
  nameAr: 'شركة رازا المحدودة',
  nameEn: 'RAZA CO. LTD',
  tagline: 'خدمات الصيانة والتشغيل',
  crNumber: '7011126112',
  vatNumber: '',
  address: 'المدينة المنورة',
  phone: '',
  hq: { label: 'المقر', lat: null, lng: null },
  logoUrl: '',
};

const services = [
  { id: 'ac-inspect', nameAr: 'كشف وإصلاح مكيف', category: 'ac', price: 150, unit: 'خدمة' },
  { id: 'ac-clean', nameAr: 'غسيل وتنظيف مكيف', category: 'ac', price: 75, unit: 'وحدة' },
  { id: 'ac-gas', nameAr: 'تعبئة فريون R410A', category: 'ac', price: 90, unit: 'كجم' },
  { id: 'el-inspect', nameAr: 'كشف كهربائي', category: 'electric', price: 100, unit: 'خدمة' },
  { id: 'el-breaker', nameAr: 'استبدال قاطع كهربائي', category: 'electric', price: 80, unit: 'قطعة' },
  { id: 'pl-inspect', nameAr: 'كشف سباكة', category: 'plumbing', price: 100, unit: 'خدمة' },
  { id: 'pl-leak', nameAr: 'إصلاح تسريب', category: 'plumbing', price: 120, unit: 'خدمة' },
  { id: 'gen-visit', nameAr: 'زيارة صيانة عامة', category: 'other', price: 100, unit: 'زيارة' },
];

// حسابات تجريبية — غيّر أسماءها وأرقامها أو أوقفها من لوحة الإدارة بعد التجربة
const staff = [
  { empId: 'A-0001', name: 'مدير النظام', phone: '+966500000001', role: 'admin', specialties: [] },
  { empId: 'S-1001', name: 'مشرف تجريبي', phone: '+966500000002', role: 'supervisor', specialties: [] },
  { empId: 'T-1001', name: 'فني تكييف تجريبي', phone: '+966500000003', role: 'technician', specialties: ['ac'] },
  { empId: 'T-1002', name: 'فني كهرباء تجريبي', phone: '+966500000004', role: 'technician', specialties: ['electric', 'ac'] },
  { empId: 'T-1003', name: 'فني سباكة تجريبي', phone: '+966500000005', role: 'technician', specialties: ['plumbing'] },
];

const companyRef = db.doc('settings/company');
if (!(await companyRef.get()).exists) {
  await companyRef.set({ ...company, updatedAt: FieldValue.serverTimestamp() });
  console.log('✓ إعدادات الشركة');
} else {
  console.log('• إعدادات الشركة موجودة مسبقًا (لم تُستبدل)');
}

for (const s of services) {
  const { id, ...data } = s;
  await db.doc(`services/${id}`).set({ ...data, active: true, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}
console.log(`✓ ${services.length} خدمات`);

for (const s of staff) {
  const email = `${s.empId.toLowerCase()}@${DOMAIN}`;
  let user;
  try {
    user = await auth.getUserByEmail(email);
    console.log(`• ${s.empId} موجود مسبقًا`);
  } catch {
    user = await auth.createUser({ email, password, displayName: s.name });
    console.log(`✓ ${s.empId} (${s.name})`);
  }
  await auth.setCustomUserClaims(user.uid, { role: s.role });
  const ref = db.doc(`staff/${user.uid}`);
  if (!(await ref.get()).exists) {
    await ref.set({
      ...s,
      active: true,
      availability: s.role === 'technician' ? 'available' : 'off',
      rating: null,
      fcmTokens: [],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
}
console.log('تم تحميل البيانات الأولية.');
