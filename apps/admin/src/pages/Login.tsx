import { useState, type FormEvent } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth, staffEmail } from '../fb';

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
      await signInWithEmailAndPassword(auth, staffEmail(empId), password);
    } catch {
      setError('الرقم الوظيفي أو كلمة المرور غير صحيحة');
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
