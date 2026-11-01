import { useState } from 'react';
import { collection, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../fb';
import { downloadCsv, fmt, localPhone } from '../labels';
import type { Customer } from '../types';
import { useCol } from '../useCol';

export default function Customers() {
  const { items, loading } = useCol<Customer>(() => query(collection(db, 'customers'), orderBy('createdAt', 'desc'), limit(2000)));
  const [q, setQ] = useState('');
  const list = items.filter((c) => !q.trim() || c.name?.includes(q.trim()) || localPhone(c.phone).includes(q.trim()));
  return (
    <>
      <div className="row between">
        <h1>العملاء</h1>
        <button className="btn outline" disabled={!list.length} onClick={() => downloadCsv('العملاء', ['الاسم', 'الجوال', 'النوع', 'الرقم الضريبي', 'المصدر', 'تاريخ التسجيل'],
          list.map((c) => [c.name, localPhone(c.phone), c.type === 'company' ? 'منشأة' : 'فرد', c.vatNumber ?? '', c.source === 'phone' ? 'هاتفي' : 'تطبيق', fmt(c.createdAt)]))}>تصدير إلى Excel</button>
      </div>
      <div className="card row"><label className="f">بحث<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="الاسم أو الجوال" /></label></div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>الاسم</th><th>الجوال</th><th>النوع</th><th>الرقم الضريبي</th><th>المصدر</th><th>تاريخ التسجيل</th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td><td dir="ltr">{localPhone(c.phone)}</td><td>{c.type === 'company' ? 'منشأة' : 'فرد'}</td>
                <td dir="ltr">{c.vatNumber || '—'}</td><td>{c.source === 'phone' ? 'بلاغ هاتفي' : 'التطبيق'}</td><td>{fmt(c.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading ? <p className="muted">جارٍ التحميل…</p> : !list.length ? <p className="muted">لا يوجد عملاء بعد.</p> : null}
      </div>
    </>
  );
}
