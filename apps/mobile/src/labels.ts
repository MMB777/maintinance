import type { Category, OrderStatus, Preferred, Role, Ts } from './types';
import type { Tone } from './theme';

export const CATEGORIES: Category[] = ['ac', 'electric', 'plumbing', 'other'];
export const CATEGORY_LABEL: Record<Category, string> = { ac: 'تكييف', electric: 'كهرباء', plumbing: 'سباكة', other: 'أخرى' };
export const CATEGORY_ICON: Record<Category, 'wind' | 'zap' | 'droplet' | 'grid'> = {
  ac: 'wind', electric: 'zap', plumbing: 'droplet', other: 'grid',
};

export const STATUS: Record<OrderStatus, { label: string; customer: string; tone: Tone }> = {
  pending_dispatch: { label: 'بانتظار التوجيه', customer: 'تم استلام البلاغ', tone: 'blue' },
  awaiting_acceptance: { label: 'بانتظار قبول الفني', customer: 'جارٍ توجيه فني', tone: 'orange' },
  accepted: { label: 'قبِل الفني المهمة', customer: 'تم تعيين فني', tone: 'green' },
  en_route: { label: 'الفني في الطريق', customer: 'الفني في الطريق', tone: 'orange' },
  in_progress: { label: 'قيد التنفيذ', customer: 'قيد التنفيذ', tone: 'orange' },
  completed: { label: 'مكتمل', customer: 'مكتمل', tone: 'green' },
  closed: { label: 'مغلق', customer: 'مغلق', tone: 'gray' },
  cancelled: { label: 'ملغى', customer: 'ملغى', tone: 'red' },
};
export const OPEN_STATUSES: OrderStatus[] = ['pending_dispatch', 'awaiting_acceptance', 'accepted', 'en_route', 'in_progress'];

export const TIMELINE_LABEL: Record<string, string> = {
  created: 'تم استلام البلاغ',
  dispatched: 'تم توجيه فني',
  accepted: 'قبِل الفني المهمة',
  declined: 'اعتذر الفني',
  expired: 'انتهت مهلة القبول',
};

export const PREFERRED: Record<Preferred, string> = {
  asap: 'في أقرب وقت',
  today_evening: 'اليوم مساءً',
  tomorrow_morning: 'غدًا صباحًا',
  tomorrow_evening: 'غدًا مساءً',
};

export const ROLE_LABEL: Record<Role, string> = {
  customer: 'عميل', technician: 'فني', supervisor: 'مشرف صيانة', admin: 'مدير النظام',
};

export const AVAILABILITY: Record<'available' | 'busy' | 'off', { label: string; tone: Tone }> = {
  available: { label: 'متاح', tone: 'green' },
  busy: { label: 'مشغول', tone: 'orange' },
  off: { label: 'غير متاح', tone: 'gray' },
};

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export const toDate = (t: Ts | null | undefined): Date | null => {
  if (!t) return null;
  // تقصير أجزاء الثانية إلى 3 أرقام حتى تقرأها كل الأجهزة
  const d = new Date(String(t).replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1'));
  return isNaN(d.getTime()) ? null : d;
};

export function fmtTime(d: Date | null): string {
  if (!d) return '';
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'ص' : 'م'}`;
}

export function fmtDate(d: Date | null): string {
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '';
}

export function fmtToday(): string {
  const d = new Date();
  return `${DAYS[d.getDay()]}، ${fmtDate(d)}`;
}

export function fmtWhen(t: Ts | null | undefined): string {
  const d = toDate(t);
  if (!d) return '';
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return 'الآن';
  if (s < 3600) return `منذ ${Math.floor(s / 60)} د`;
  if (new Date().toDateString() === d.toDateString()) return fmtTime(d);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** المتبقي من مهلة القبول بصيغة 09:42، أو null إذا انتهت */
export function remaining(deadline: Ts | null, now: number): string | null {
  const d = toDate(deadline);
  if (!d) return null;
  const s = Math.floor((d.getTime() - now) / 1000);
  if (s <= 0) return null;
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** 05XXXXXXXX → +9665XXXXXXXX (أو null إذا كان غير صحيح) */
export function normPhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, '');
  const m = digits.match(/^(?:\+?966|00966|0)?(5\d{8})$/);
  return m ? `+966${m[1]}` : null;
}

export const localPhone = (p: string | null | undefined) => (p ? p.replace(/^\+966/, '0') : '');
export const maskPhone = (p: string) => {
  const l = localPhone(p);
  return l.length === 10 ? `${l.slice(0, 2)}•• ••• ${l.slice(6)}` : l;
};
