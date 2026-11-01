import { getApp } from '@react-native-firebase/app';
import { getAuth } from '@react-native-firebase/auth';
import { getFirestore } from '@react-native-firebase/firestore';
import { getFunctions, httpsCallable } from '@react-native-firebase/functions';
import { getStorage } from '@react-native-firebase/storage';
import { FUNCTIONS_REGION } from './config';

export const auth = getAuth();
export const db = getFirestore();
export const storage = getStorage();
export const fns = getFunctions(getApp(), FUNCTIONS_REGION);

/** استدعاء دالة خادم مع رسالة خطأ عربية واضحة */
export async function call<T = unknown>(name: string, data: object): Promise<T> {
  try {
    const res = await httpsCallable(fns, name)(data);
    return res.data as T;
  } catch (e: any) {
    const msg = typeof e?.message === 'string' && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذر الاتصال بالخادم، تحقق من الإنترنت وحاول مرة أخرى';
    throw new Error(msg);
  }
}

const AUTH_ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'الرقم الوظيفي أو كلمة المرور غير صحيحة',
  'auth/wrong-password': 'الرقم الوظيفي أو كلمة المرور غير صحيحة',
  'auth/user-not-found': 'الرقم الوظيفي أو كلمة المرور غير صحيحة',
  'auth/invalid-email': 'الرقم الوظيفي غير صحيح',
  'auth/user-disabled': 'هذا الحساب موقوف، راجع الإدارة',
  'auth/too-many-requests': 'محاولات كثيرة، انتظر قليلًا ثم حاول مرة أخرى',
  'auth/invalid-phone-number': 'رقم الجوال غير صحيح',
  'auth/invalid-verification-code': 'رمز التحقق غير صحيح',
  'auth/session-expired': 'انتهت صلاحية الرمز، اطلب رمزًا جديدًا',
  'auth/code-expired': 'انتهت صلاحية الرمز، اطلب رمزًا جديدًا',
  'auth/quota-exceeded': 'تعذر إرسال الرسالة حاليًا، حاول لاحقًا',
  'auth/network-request-failed': 'لا يوجد اتصال بالإنترنت',
};
export const authError = (e: any) => AUTH_ERRORS[e?.code] ?? 'حدث خطأ، حاول مرة أخرى';
