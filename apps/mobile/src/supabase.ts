import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import type { Photo } from './types';

// تُضاف قيمتاهما وقت البناء من إعدادات GitHub (ليستا سرّيتين)
const URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const configured = !!(URL && KEY);

export const supabase = createClient(URL || 'https://not-configured.supabase.co', KEY || 'not-configured', {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

// تجديد الدخول يعمل فقط والتطبيق مفتوح
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()));
}

const hasArabic = (s: string) => /[؀-ۿ]/.test(s);

/** رسالة خطأ عربية مفهومة */
export function friendly(e: unknown, fallback = 'تعذر الاتصال بالخادم، تحقق من الإنترنت وحاول مرة أخرى'): string {
  const m = (e as { message?: unknown })?.message;
  return typeof m === 'string' && hasArabic(m) ? m : fallback;
}

/** نتيجة استعلام أو رمي خطأ */
export function rows<T>(res: { data: T[] | null; error: unknown }): T[] {
  if (res.error) throw new Error(friendly(res.error));
  return res.data ?? [];
}

/** استدعاء دالة في قاعدة البيانات */
export async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(friendly(error));
  return data as T;
}

/** إرسال إشعارات آخر تغيير على البلاغ (لا يوقف العملية إن تعذر) */
export function notify(orderId: string) {
  supabase.functions.invoke('notify', { body: { orderId } }).catch(() => {});
}

/** رفع صورة إلى مجلد المستخدم */
export async function uploadPhoto(uri: string, uid: string): Promise<Photo> {
  const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const body = await (await fetch(uri)).arrayBuffer();
  const bucket = supabase.storage.from('uploads');
  const { error } = await bucket.upload(path, body, { contentType: 'image/jpeg' });
  if (error) throw error;
  return { path, url: bucket.getPublicUrl(path).data.publicUrl };
}

const AUTH_ERRORS: Record<string, string> = {
  invalid_credentials: 'الرقم الوظيفي أو كلمة المرور غير صحيحة',
  user_banned: 'هذا الحساب موقوف، راجع الإدارة',
  otp_expired: 'رمز التحقق غير صحيح أو انتهت صلاحيته',
  over_request_rate_limit: 'محاولات كثيرة، انتظر قليلًا ثم حاول مرة أخرى',
  over_sms_send_rate_limit: 'محاولات كثيرة، انتظر قليلًا ثم حاول مرة أخرى',
  sms_send_failed: 'تعذر إرسال الرسالة حاليًا، حاول لاحقًا',
  phone_provider_disabled: 'الدخول بالجوال غير مفعّل بعد، راجع الإدارة',
  validation_failed: 'البيانات المدخلة غير صحيحة',
};
export const authError = (e: unknown) => {
  const err = e as { code?: string; name?: string };
  if (!configured) return 'التطبيق غير مربوط بالخادم بعد';
  if (err?.code && AUTH_ERRORS[err.code]) return AUTH_ERRORS[err.code];
  if (err?.name === 'AuthRetryableFetchError') return 'لا يوجد اتصال بالإنترنت';
  return 'حدث خطأ، حاول مرة أخرى';
};
