import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { getStorage } from 'firebase/storage';

/** إعدادات تطبيق الويب من Firebase تُمرَّر وقت البناء (VITE_FIREBASE_CONFIG) */
function readConfig(): FirebaseOptions | null {
  try {
    const raw = (import.meta.env.VITE_FIREBASE_CONFIG as string | undefined)?.trim();
    if (!raw) return null;
    // يقبل الصيغة المنسوخة من Firebase مباشرة: const firebaseConfig = { apiKey: "..." };
    const body = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)
      .replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g, '$1"$2":')
      .replace(/'/g, '"')
      .replace(/,\s*}/g, '}');
    return JSON.parse(body) as FirebaseOptions;
  } catch {
    return null;
  }
}

export const firebaseConfig = readConfig();
const app = initializeApp(firebaseConfig ?? { apiKey: 'missing', projectId: 'missing', appId: 'missing' });
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
// يجب أن تطابق منطقة دوال الخادم
export const fns = getFunctions(app, 'me-central2');

export const STAFF_EMAIL_DOMAIN = 'staff.local';
export const staffEmail = (empId: string) => `${empId.trim().toLowerCase()}@${STAFF_EMAIL_DOMAIN}`;

export async function call<T = unknown>(name: string, data: object): Promise<T> {
  try {
    const res = await httpsCallable(fns, name)(data);
    return res.data as T;
  } catch (e: any) {
    throw new Error(typeof e?.message === 'string' && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذر الاتصال بالخادم');
  }
}
