import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getIdTokenResult, onAuthStateChanged, signOut, type FirebaseAuthTypes } from '@react-native-firebase/auth';
import { doc, onSnapshot } from '@react-native-firebase/firestore';
import { auth, db } from './fb';
import { listenForeground, registerPush, unregisterPush, type PushTarget } from './push';
import type { Customer, Role, Staff } from './types';

interface AuthState {
  /** اكتمل التحقق من الدخول وقراءة ملف المستخدم */
  ready: boolean;
  user: FirebaseAuthTypes.User | null;
  role: Role | null;
  staff: Staff | null;
  customer: Customer | null;
  signOutApp: () => Promise<void>;
}

const Ctx = createContext<AuthState>({
  ready: false, user: null, role: null, staff: null, customer: null, signOutApp: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (u) => {
        setProfileReady(false);
        setUser(u);
        if (!u) {
          setRole(null);
          setAuthReady(true);
          return;
        }
        try {
          // تحديث الرمز لقراءة أحدث صلاحية حددتها الإدارة
          const t = await getIdTokenResult(u, true);
          const r = t.claims.role as string | undefined;
          setRole(r === 'technician' || r === 'supervisor' || r === 'admin' ? r : 'customer');
        } catch {
          setRole('customer');
        }
        setAuthReady(true);
      }),
    [],
  );

  const target: PushTarget | null = useMemo(() => {
    if (!user || !role) return null;
    if (role === 'customer') return user.phoneNumber ? { col: 'customers', id: user.phoneNumber } : null;
    return { col: 'staff', id: user.uid };
  }, [user, role]);

  // متابعة ملف المستخدم
  useEffect(() => {
    setStaff(null);
    setCustomer(null);
    if (!target) {
      setProfileReady(true);
      return;
    }
    return onSnapshot(
      doc(db, target.col, target.id),
      (s) => {
        const data = s.exists() ? { id: s.id, ...s.data() } : null;
        if (target.col === 'staff') setStaff(data as Staff | null);
        else setCustomer(data as Customer | null);
        setProfileReady(true);
      },
      () => setProfileReady(true),
    );
  }, [target]);

  // الإشعارات: تُسجَّل بعد وجود ملف المستخدم
  const hasProfile = !!(staff || customer);
  useEffect(() => {
    if (!target || !hasProfile) return;
    let unsubRefresh: (() => void) | undefined;
    registerPush(target).then((u) => (unsubRefresh = u));
    const unsubMsg = listenForeground();
    return () => {
      unsubRefresh?.();
      unsubMsg();
    };
  }, [target, hasProfile]);

  const value: AuthState = {
    ready: authReady && (!user || profileReady),
    user,
    role,
    staff,
    customer,
    signOutApp: async () => {
      if (target) await unregisterPush(target);
      await signOut(auth);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
