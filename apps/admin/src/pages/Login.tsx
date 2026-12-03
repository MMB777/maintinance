import { useState, type FormEvent } from 'react';
import { staffEmail, supabase } from '../sb';

export default function Login({ company }: { company: string }) {
  const [empId, setEmpId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email: staffEmail(empId), password });
      if (err) throw err;
    } catch (err: any) {
      setError(err?.code === 'user_banned' ? 'هذا الحساب موقوف' : 'الرقم الوظيفي أو كلمة المرور غير صحيحة');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <div>
          <h1>لوحة الإدارة</h1>
          <p className="muted">{company}</p>
        </div>
        <label className="f">الرقم الوظيفي<input value={empId} onChange={(e) => setEmpId(e.target.value)} placeholder="A-0001" autoFocus dir="ltr" /></label>
        <label className="f">كلمة المرور<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" /></label>
        {error ? <div className="error" role="alert">{error}</div> : null}
        <button className="btn" disabled={busy}>{busy ? 'جارٍ الدخول…' : 'دخول'}</button>
      </form>
    </div>
  );
}
