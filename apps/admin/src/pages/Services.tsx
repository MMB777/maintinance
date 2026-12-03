import { useState, type FormEvent } from 'react';
import { fetchServices } from '../rows';
import { must, supabase } from '../sb';
import { CATEGORIES, CATEGORY_LABEL } from '../labels';
import type { Service } from '../types';
import { useTable } from '../useTable';

const EMPTY = { nameAr: '', category: 'ac', price: '', unit: 'خدمة' };

export default function Services() {
  const { items } = useTable<Service>('services', fetchServices);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const sorted = [...items].sort((a, b) => a.category.localeCompare(b.category) || a.nameAr.localeCompare(b.nameAr, 'ar'));

  async function add(e: FormEvent) {
    e.preventDefault();
    const price = Number(form.price);
    if (!form.nameAr.trim() || !(price >= 0)) return setError('أدخل اسم الخدمة وسعرًا صحيحًا');
    setError('');
    try {
      await must(supabase.from('services').insert({ name_ar: form.nameAr.trim(), category: form.category, price, unit: form.unit.trim() || 'خدمة', active: true }));
      setForm(EMPTY);
    } catch (err: any) {
      setError(err.message);
    }
  }

  const patch = (id: string, data: { price?: number; active?: boolean }) =>
    must(supabase.from('services').update({ ...data, updated_at: new Date().toISOString() }).eq('id', id)).catch((err) => setError(err.message));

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
                <td><button className="btn small danger" onClick={() => confirm(`حذف «${s.nameAr}»؟`) && must(supabase.from('services').delete().eq('id', s.id)).catch((err) => setError(err.message))}>حذف</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
