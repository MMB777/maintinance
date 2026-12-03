import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { configured, supabase } from './sb';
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

  // حالة الدخول (لا تُستدعى قاعدة البيانات داخل المستمع نفسه)
  const [session, setSession] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession((prev) => (prev?.id === s?.user.id && prev !== undefined ? prev : s?.user ?? null)));
    return () => data.subscription.unsubscribe();
  }, []);
  // صلاحية المدير من جدول الموظفين
  useEffect(() => {
    if (session === undefined) return;
    if (!session) {
      setIsAdmin(false);
      setUser(null);
      return;
    }
    supabase.from('profiles').select('role, active').eq('id', session.id).maybeSingle().then(({ data }) => {
      setIsAdmin(!!data && data.active && data.role === 'admin');
      setUser(session);
    });
  }, [session]);
  useEffect(() => {
    const load = () =>
      supabase.from('company_settings').select('name_ar').eq('id', 1).maybeSingle().then(({ data }) => data?.name_ar && setCompany(data.name_ar));
    load();
    const ch = supabase.channel('admin-company').on('postgres_changes', { event: '*', schema: 'public', table: 'company_settings' }, load).subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);
  useEffect(() => {
    location.hash = page;
    document.title = `${company} — لوحة الإدارة`;
  }, [page, company]);

  if (!configured) {
    return (
      <div className="login"><div className="card">
        <h2>اللوحة غير مربوطة بقاعدة البيانات بعد</h2>
        <p className="muted">أضف المتغير SUPABASE_ANON_KEY في إعدادات GitHub ثم أعد تشغيل النشر (راجع ملف README).</p>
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
        <button className="btn outline" onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>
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
        <button onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>
      </nav>
      <main className="main">{current.el}</main>
    </div>
  );
}
