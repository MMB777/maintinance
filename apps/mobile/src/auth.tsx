import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toCustomer, toStaff } from './rows';
import { listenForeground, registerPush, unregisterPush } from './push';
import { supabase } from './supabase';
import type { Customer, Role, Staff } from './types';

export interface AppUser {
  uid: string;
  /** بصيغة +9665XXXXXXXX للعملاء */
  phoneNumber: string | null;
}

interface AuthState {
  /** اكتمل التحقق من الدخول وقراءة ملف المستخدم */
  ready: boolean;
  user: AppUser | null;
  role: Role | null;
  staff: Staff | null;
  customer: Customer | null;
  /** إعادة قراءة ملف المستخدم بعد تعديله */
  refreshProfile: () => Promise<void>;
  signOutApp: () => Promise<void>;
}

const Ctx = createContext<AuthState>({
  ready: false, user: null, role: null, staff: null, customer: null, refreshProfile: async () => {}, signOutApp: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const loadRef = useRef<() => Promise<void>>(async () => {});

  // حالة الدخول (لا تُستدعى قاعدة البيانات داخل هذا المستمع)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      const next: AppUser | null = u ? { uid: u.id, phoneNumber: u.phone ? `+${u.phone.replace(/^\+/, '')}` : null } : null;
      setUser((prev) => (prev?.uid === next?.uid && prev?.phoneNumber === next?.phoneNumber ? prev : next));
      setAuthReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // ملف المستخدم: موظف من جدول الموظفين، وإلا فهو عميل
  useEffect(() => {
    setRole(null);
    setStaff(null);
    setCustomer(null);
    if (!user) {
      setProfileReady(true);
      return;
    }
    setProfileReady(false);
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const p = await supabase.from('profiles').select('*').eq('id', user.uid).maybeSingle();
        if (p.error) throw p.error;
        let c: Customer | null = null;
        if (!(p.data && p.data.active) && user.phoneNumber) {
          const r = await supabase.from('customers').select('*').eq('phone', user.phoneNumber).maybeSingle();
          if (r.error) throw r.error;
          c = r.data ? toCustomer(r.data) : null;
        }
        if (!alive) return;
        const isStaff = !!(p.data && p.data.active);
        setStaff(isStaff ? toStaff(p.data!) : null);
        setRole(isStaff ? (p.data!.role as Role) : 'customer');
        setCustomer(c);
        setProfileReady(true);
      } catch {
        // انقطاع الإنترنت: إعادة المحاولة بعد قليل
        if (alive) retry = setTimeout(load, 3000);
      }
    };
    loadRef.current = load;
    load();
    let ch = supabase.channel(`me-${user.uid}`).on(
      'postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${user.uid}` }, () => load(),
    );
    if (user.phoneNumber) {
      ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: 'customers', filter: `phone=eq.${user.phoneNumber}` }, () => load());
    }
    ch.subscribe();
    return () => {
      alive = false;
      clearTimeout(retry);
      supabase.removeChannel(ch);
    };
  }, [user]);

  // الإشعارات: تُسجَّل بعد وجود ملف المستخدم
  const hasProfile = !!(staff || customer);
  useEffect(() => {
    if (!user || !hasProfile) return;
    let unsubRefresh: (() => void) | undefined;
    registerPush().then((u) => (unsubRefresh = u));
    const unsubMsg = listenForeground();
    return () => {
      unsubRefresh?.();
      unsubMsg();
    };
  }, [user, hasProfile]);

  const refreshProfile = useCallback(() => loadRef.current(), []);

  const value: AuthState = {
    ready: authReady && (!user || profileReady),
    user,
    role,
    staff,
    customer,
    refreshProfile,
    signOutApp: async () => {
      await unregisterPush();
      await supabase.auth.signOut();
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
