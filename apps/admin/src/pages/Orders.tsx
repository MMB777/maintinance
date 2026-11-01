import { useMemo, useState } from 'react';
import { collection, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../fb';
import { CATEGORY_LABEL, STATUS, TIMELINE_LABEL, downloadCsv, fmt, localPhone } from '../labels';
import type { Order } from '../types';
import { useCol } from '../useCol';

export default function Orders() {
  const { items, loading } = useCol<Order>(() => query(collection(db, 'workOrders'), orderBy('createdAt', 'desc'), limit(1000)));
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Order | null>(null);

  const list = useMemo(() => {
    const t = q.trim();
    return items.filter((o) => (status === 'all' || o.status === status) && (!t || o.number.includes(t.toUpperCase()) || o.customerName.includes(t) || localPhone(o.customerPhone).includes(t)));
  }, [items, status, q]);

  function exportCsv() {
    downloadCsv('البلاغات', ['الرقم', 'التاريخ', 'الخدمة', 'الوصف', 'الأولوية', 'العميل', 'الجوال', 'العنوان', 'الفني', 'المشرف', 'الحالة', 'المصدر'],
      list.map((o) => [o.number, fmt(o.createdAt), CATEGORY_LABEL[o.category], o.description, o.priority === 'urgent' ? 'طارئ' : 'عادي', o.customerName,
        localPhone(o.customerPhone), o.location?.text ?? '', o.technicianName ?? '', o.supervisorName ?? '', STATUS[o.status]?.label ?? o.status, o.source === 'phone' ? 'هاتفي' : 'تطبيق']));
  }

  return (
    <>
      <div className="row between"><h1>البلاغات</h1><button className="btn outline" onClick={exportCsv} disabled={!list.length}>تصدير إلى Excel</button></div>
      <div className="card row">
        <label className="f">بحث<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="رقم البلاغ أو اسم العميل أو الجوال" /></label>
        <label className="f">الحالة
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">الكل</option>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
      </div>
      {open ? (
        <div className="card panel">
          <div className="row between"><h2 dir="ltr">{open.number}</h2><button className="btn small outline" onClick={() => setOpen(null)}>إغلاق</button></div>
          <div className="row"><span className={`badge ${STATUS[open.status]?.tone}`}>{STATUS[open.status]?.label}</span><span className="badge">{CATEGORY_LABEL[open.category]}</span>{open.priority === 'urgent' ? <span className="badge red">طارئ</span> : null}</div>
          <p>{open.description}</p>
          <p className="muted">{`${open.customerName} · ${localPhone(open.customerPhone)} · ${open.location?.text ?? ''}`}</p>
          {open.location?.lat != null ? <a href={`https://www.google.com/maps/search/?api=1&query=${open.location.lat},${open.location.lng}`} target="_blank" rel="noreferrer">فتح الموقع في الخرائط</a> : null}
          <h3>مسار البلاغ</h3>
          <ol className="timeline">
            {[...(open.timeline ?? [])].sort((a, b) => a.at.toMillis() - b.at.toMillis()).map((t, i) => (
              <li key={i}>{`${TIMELINE_LABEL[t.type] ?? t.type} — ${fmt(t.at)} — ${t.byName}${t.note ? ` (${t.note})` : ''}`}</li>
            ))}
          </ol>
        </div>
      ) : null}
      <div className="card table-wrap">
        <table>
          <thead><tr><th>الرقم</th><th>التاريخ</th><th>الخدمة</th><th>العميل</th><th>الفني</th><th>الحالة</th></tr></thead>
          <tbody>
            {list.map((o) => (
              <tr key={o.id} className="click" onClick={() => setOpen(o)}>
                <td dir="ltr">{o.number}</td><td>{fmt(o.createdAt)}</td><td>{CATEGORY_LABEL[o.category]}</td><td>{o.customerName}</td><td>{o.technicianName ?? '—'}</td>
                <td><span className={`badge ${STATUS[o.status]?.tone}`}>{STATUS[o.status]?.label}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading ? <p className="muted">جارٍ التحميل…</p> : !list.length ? <p className="muted">لا توجد بلاغات مطابقة.</p> : null}
      </div>
    </>
  );
}
