import type { Timestamp } from 'firebase/firestore';

export const CATEGORIES = ['ac', 'electric', 'plumbing', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<string, string> = { ac: 'تكييف', electric: 'كهرباء', plumbing: 'سباكة', other: 'أخرى' };

export const STATUS: Record<string, { label: string; tone: string }> = {
  pending_dispatch: { label: 'بانتظار التوجيه', tone: 'blue' },
  awaiting_acceptance: { label: 'بانتظار قبول الفني', tone: 'orange' },
  accepted: { label: 'قبِل الفني المهمة', tone: 'green' },
  en_route: { label: 'الفني في الطريق', tone: 'orange' },
  in_progress: { label: 'قيد التنفيذ', tone: 'orange' },
  completed: { label: 'مكتمل', tone: 'green' },
  closed: { label: 'مغلق', tone: 'gray' },
  cancelled: { label: 'ملغى', tone: 'red' },
};

export const TIMELINE_LABEL: Record<string, string> = {
  created: 'تم استلام البلاغ', dispatched: 'تم توجيه فني', accepted: 'قبِل الفني المهمة', declined: 'اعتذر الفني', expired: 'انتهت مهلة القبول',
};

export const ROLE_LABEL: Record<string, string> = { technician: 'فني', supervisor: 'مشرف', admin: 'مدير النظام' };
export const AVAILABILITY: Record<string, string> = { available: 'متاح', busy: 'مشغول', off: 'غير متاح' };

export function fmt(t: Timestamp | null | undefined): string {
  if (!t) return '';
  const d = t.toDate();
  const h = d.getHours();
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`;
}

export const localPhone = (p?: string | null) => (p ? p.replace(/^\+966/, '0') : '');

/** تصدير جدول إلى ملف CSV يفتح في Excel مع دعم العربية */
export function downloadCsv(name: string, header: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + [header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${name}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
