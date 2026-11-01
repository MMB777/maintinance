import { useState, type FormEvent } from 'react';
import { addDoc, collection, deleteDoc, doc, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../fb';
import { CATEGORIES, CATEGORY_LABEL } from '../labels';
import type { Service } from '../types';
import { useCol } from '../useCol';

const EMPTY = { nameAr: '', category: 'ac', price: '', unit: 'خدمة' };

export default function Services() {
  const { items } = useCol<Service>(() => query(collection(db, 'services')));
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const sorted = [...items].sort((a, b) => a.category.localeCompare(b.category) || a.nameAr.localeCompare(b.nameAr, 'ar'));

  async function add(e: FormEvent) {
    e.preventDefault();
    const price = Number(form.price);
    if (!form.nameAr.trim() || !(price >= 0)) return setError('أدخل اسم الخدمة وسعرًا صحيحًا');
    setError('');
    await addDoc(collection(db, 'services'), { nameAr: form.nameAr.trim(), category: form.category, price, unit: form.unit.trim() || 'خدمة', active: true, updatedAt: serverTimestamp() });
    setForm(EMPTY);
  }

  const patch = (id: string, data: Partial<Service>) => updateDoc(doc(db, 'services', id), { ...data, updatedAt: serverTimestamp() });

  return (
    <>
      <h1>الخدمات والأسعار</h1>
      <p className="muted">الأسعار قبل ضريبة القيمة المضافة. تُستخدم في الفواتير ابتداءً من المرحلة الثالثة.</p>
      <form className="card row" onSubmit={add}>
        <label className="f">اسم الخدمة<input value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} /></label>
        <label className="f">التصنيف
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </label>
        <label className="f">السعر (ر.س)<input type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} dir="ltr" /></label>
        <label className="f">الوحدة<input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></label>
        <button className="btn">إضافة</button>
        {error ? <div className="error">{error}</div> : null}
      </form>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>الخدمة</th><th>التصنيف</th><th>السعر</th><th>الوحدة</th><th>الحالة</th><th></th></tr></thead>
          <tbody>
            {sorted.map((s) => (
              <tr key={s.id}>
                <td>{s.nameAr}</td><td>{CATEGORY_LABEL[s.category]}</td>
                <td><input type="number" min="0" step="0.01" defaultValue={s.price} dir="ltr" style={{ width: 110 }} onBlur={(e) => Number(e.target.value) !== s.price && patch(s.id, { price: Number(e.target.value) })} /></td>
                <td>{s.unit}</td>
                <td><button className={`btn small ${s.active ? 'outline' : 'danger'}`} onClick={() => patch(s.id, { active: !s.active })}>{s.active ? 'مفعّلة' : 'موقوفة'}</button></td>
                <td><button className="btn small danger" onClick={() => confirm(`حذف «${s.nameAr}»؟`) && deleteDoc(doc(db, 'services', s.id))}>حذف</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
