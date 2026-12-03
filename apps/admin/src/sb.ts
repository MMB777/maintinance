import { createClient } from '@supabase/supabase-js';

// عنوان المشروع والمفتاح العام يُمرَّران وقت البناء من إعدادات GitHub
const URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
export const configured = !!(URL && KEY);

export const supabase = createClient(URL || 'https://not-configured.supabase.co', KEY || 'not-configured');

export const STAFF_EMAIL_DOMAIN = 'staff.local';
export const staffEmail = (empId: string) => `${empId.trim().toLowerCase()}@${STAFF_EMAIL_DOMAIN}`;

const arabic = (s: unknown) => typeof s === 'string' && /[؀-ۿ]/.test(s);

/** نتيجة استعلام أو رمي خطأ */
export function rows<T>(res: { data: T[] | null; error: unknown }): T[] {
  if (res.error) throw new Error(arabic((res.error as Error).message) ? (res.error as Error).message : 'تعذر الاتصال بالخادم');
  return res.data ?? [];
}

/** تنفيذ تعديل مع رسالة خطأ عربية */
export async function must(p: PromiseLike<{ error: unknown }>) {
  const { error } = await p;
  if (error) throw new Error(arabic((error as Error).message) ? (error as Error).message : 'تعذر الحفظ، تحقق من الاتصال');
}

/** استدعاء دالة إدارة الموظفين في الخادم */
export async function staffAdmin(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('staff-admin', { body });
  if (error) {
    let text = 'تعذر الاتصال بالخادم';
    try {
      const j = await (error as { context?: Response }).context?.json();
      if (arabic(j?.error)) text = j.error;
    } catch {
      // تجاهل
    }
    throw new Error(text);
  }
  return data;
}
