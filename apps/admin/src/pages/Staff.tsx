import { useState, type FormEvent } from 'react';
import { fetchStaff } from '../rows';
import { staffAdmin } from '../sb';
import { AVAILABILITY, CATEGORIES, CATEGORY_LABEL, ROLE_LABEL, localPhone } from '../labels';
import type { StaffMember } from '../types';
import { useTable } from '../useTable';

const EMPTY = { empId: '', name: '', phone: '', role: 'technician', specialties: [] as string[], password: '' };

function Specialties({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="checks">
      {CATEGORIES.map((c) => (
        <label key={c}>
          <input type="checkbox" checked={value.includes(c)} onChange={(e) => onChange(e.target.checked ? [...value, c] : value.filter((x) => x !== c))} />
          {CATEGORY_LABEL[c]}
        </label>
      ))}
    </div>
  );
}

export default function Staff() {
  const { items } = useTable<StaffMember>('profiles', fetchStaff);
  const [form, setForm] = useState(EMPTY);
  const [edit, setEdit] = useState<(StaffMember & { password?: string }) | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const sorted = [...items].sort((a, b) => a.role.localeCompare(b.role) || a.empId.localeCompare(b.empId));

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: ok });
      return true;
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function create(e: FormEvent) {
    e.preventDefault();
    if (await run(() => staffAdmin({ action: 'create', ...form }), `تم إنشاء حساب ${form.name}`)) setForm(EMPTY);
  }

  async function saveEdit() {
    if (!edit) return;
    const { id, name, phone, role, specialties, active, password } = edit;
    if (await run(() => staffAdmin({ action: 'update', uid: id, name, phone, role, specialties, active, ...(password ? { password } : {}) }), 'تم حفظ التعديلات')) setEdit(null);
  }

  return (
    <>
      <h1>الموظفون</h1>
      {msg ? <div className={msg.ok ? 'ok' : 'error'} role="status">{msg.text}</div> : null}

      {edit ? (
        <div className="card panel">
          <h2>{`تعديل: ${edit.empId}`}</h2>
          <div className="row">
            <label className="f">الاسم<input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label className="f">الجوال<input value={localPhone(edit.phone)} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} dir="ltr" /></label>
            <label className="f">الدور
              <select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>
                {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="f">كلمة مرور جديدة (اختياري)<input type="password" value={edit.password ?? ''} onChange={(e) => setEdit({ ...edit, password: e.target.value })} dir="ltr" /></label>
          </div>
          {edit.role === 'technician' ? <Specialties value={edit.specialties ?? []} onChange={(v) => setEdit({ ...edit, specialties: v })} /> : null}
          <div className="checks"><label><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} />الحساب نشط</label></div>
          <div className="row">
            <button className="btn" onClick={saveEdit} disabled={busy}>حفظ</button>
            <button className="btn outline" onClick={() => setEdit(null)}>إلغاء</button>
          </div>
        </div>
      ) : (
        <form className="card panel" onSubmit={create}>
          <h2>إضافة موظف</h2>
          <div className="row">
            <label className="f">الرقم الوظيفي<input value={form.empId} onChange={(e) => setForm({ ...form, empId: e.target.value })} placeholder="T-1024" dir="ltr" required /></label>
            <label className="f">الاسم<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
            <label className="f">الجوال<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="05XXXXXXXX" dir="ltr" required /></label>
            <label className="f">الدور
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="f">كلمة المرور (8 أحرف على الأقل)<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} dir="ltr" required minLength={8} /></label>
          </div>
          {form.role === 'technician' ? <Specialties value={form.specialties} onChange={(v) => setForm({ ...form, specialties: v })} /> : null}
          <div><button className="btn" disabled={busy}>إنشاء الحساب</button></div>
          <p className="muted">يدخل الموظف إلى تطبيق الموظفين بالرقم الوظيفي وكلمة المرور.</p>
        </form>
      )}

      <div className="card table-wrap">
        <table>
          <thead><tr><th>الرقم الوظيفي</th><th>الاسم</th><th>الدور</th><th>التخصص</th><th>الجوال</th><th>الحالة</th><th></th></tr></thead>
          <tbody>
            {sorted.map((s) => (
              <tr key={s.id}>
                <td dir="ltr">{s.empId}</td><td>{s.name}</td><td>{ROLE_LABEL[s.role]}</td>
                <td>{(s.specialties ?? []).map((c) => CATEGORY_LABEL[c]).join('، ') || '—'}</td>
                <td dir="ltr">{localPhone(s.phone)}</td>
                <td>{s.active ? <span className="badge green">{s.role === 'technician' ? AVAILABILITY[s.availability] : 'نشط'}</span> : <span className="badge red">موقوف</span>}</td>
                <td><button className="btn small outline" onClick={() => setEdit({ ...s, phone: localPhone(s.phone) })}>تعديل</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
