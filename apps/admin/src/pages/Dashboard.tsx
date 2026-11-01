import { collection, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../fb';
import { CATEGORY_LABEL, STATUS, fmt } from '../labels';
import type { Order } from '../types';
import { useCol } from '../useCol';

export default function Dashboard() {
  const { items, loading } = useCol<Order>(() => query(collection(db, 'workOrders'), orderBy('createdAt', 'desc'), limit(300)));
  const today = new Date().toDateString();
  const count = (s: string) => items.filter((o) => o.status === s).length;
  const stats = [
    { label: 'بلاغات اليوم', n: items.filter((o) => o.createdAt?.toDate().toDateString() === today).length },
    { label: 'بانتظار التوجيه', n: count('pending_dispatch') },
    { label: 'بانتظار قبول الفني', n: count('awaiting_acceptance') },
    { label: 'قبِلها الفنيون', n: count('accepted') },
  ];
  return (
    <>
      <h1>لوحة المتابعة</h1>
      <div className="grid">
        {stats.map((s) => (
          <div key={s.label} className="card stat"><div className="n">{loading ? '…' : s.n}</div><div className="muted">{s.label}</div></div>
        ))}
      </div>
      <div className="card panel">
        <h2>آخر البلاغات</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>الرقم</th><th>الخدمة</th><th>العميل</th><th>الفني</th><th>الحالة</th><th>التاريخ</th></tr></thead>
            <tbody>
              {items.slice(0, 10).map((o) => (
                <tr key={o.id}>
                  <td dir="ltr">{o.number}</td><td>{CATEGORY_LABEL[o.category]}</td><td>{o.customerName}</td><td>{o.technicianName ?? '—'}</td>
                  <td><span className={`badge ${STATUS[o.status]?.tone}`}>{STATUS[o.status]?.label}</span></td><td>{fmt(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && !items.length ? <p className="muted">لا توجد بلاغات بعد.</p> : null}
      </div>
    </>
  );
}
