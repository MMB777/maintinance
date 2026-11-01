import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, firebaseConfig } from './fb';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Staff from './pages/Staff';
import Customers from './pages/Customers';
import Services from './pages/Services';
import Settings from './pages/Settings';

const PAGES = [
  { key: 'dashboard', label: 'لوحة المتابعة', el: <Dashboard /> },
  { key: 'orders', label: 'البلاغات', el: <Orders /> },
  { key: 'staff', label: 'الموظفون', el: <Staff /> },
  { key: 'customers', label: 'العملاء', el: <Customers /> },
  { key: 'services', label: 'الخدمات والأسعار', el: <Services /> },
  { key: 'settings', label: 'إعدادات الشركة', el: <Settings /> },
] as const;

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState(false);
  const [company, setCompany] = useState('لوحة الإدارة');
  const [page, setPage] = useState<string>(() => location.hash.slice(1) || 'dashboard');

  useEffect(
    () =>
      onAuthStateChanged(auth, async (u) => {
        if (u) {
          const t = await u.getIdTokenResult(true);
          setIsAdmin(t.claims.role === 'admin');
        }
        setUser(u);
      }),
    [],
  );
  useEffect(() => onSnapshot(doc(db, 'settings/company'), (s) => s.exists() && setCompany((s.get('nameAr') as string) || 'لوحة الإدارة'), () => {}), []);
  useEffect(() => {
    location.hash = page;
    document.title = `${company} — لوحة الإدارة`;
  }, [page, company]);

  if (!firebaseConfig) {
    return (
      <div className="login"><div className="card">
        <h2>لم تُضبط إعدادات Firebase</h2>
        <p className="muted">أضف السر FIREBASE_WEB_CONFIG في GitHub ثم أعد تشغيل النشر (راجع ملف README).</p>
      </div></div>
    );
  }
  if (user === undefined) return <div className="login"><p className="muted">جارٍ التحميل…</p></div>;
  if (!user) return <Login company={company} />;
  if (!isAdmin) {
    return (
      <div className="login"><div className="card">
        <h2>هذه اللوحة لمدير النظام فقط</h2>
        <p className="muted">حسابك لا يملك صلاحية الإدارة.</p>
        <button className="btn outline" onClick={() => signOut(auth)}>تسجيل الخروج</button>
      </div></div>
    );
  }

  const current = PAGES.find((p) => p.key === page) ?? PAGES[0];
  return (
    <div className="layout">
      <nav className="side" aria-label="القائمة">
        <div className="brand">{company}</div>
        {PAGES.map((p) => (
          <button key={p.key} className={p.key === current.key ? 'on' : ''} aria-current={p.key === current.key ? 'page' : undefined} onClick={() => setPage(p.key)}>
            {p.label}
          </button>
        ))}
        <div className="spacer" />
        <button onClick={() => signOut(auth)}>تسجيل الخروج</button>
      </nav>
      <main className="main">{current.el}</main>
    </div>
  );
}
