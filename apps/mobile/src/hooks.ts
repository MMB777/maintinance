import { useEffect, useState } from 'react';
import { doc, onSnapshot, type FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { db } from './fb';

type Q = FirebaseFirestoreTypes.Query;

/** قائمة مباشرة من قاعدة البيانات تتحدث تلقائيًا */
export function useLive<T>(make: () => Q | null, deps: unknown[]) {
  const [state, setState] = useState<{ loading: boolean; items: T[]; error: string | null }>({ loading: true, items: [], error: null });
  useEffect(() => {
    const q = make();
    if (!q) {
      setState({ loading: false, items: [], error: null });
      return;
    }
    return onSnapshot(
      q,
      (s) => setState({ loading: false, items: s.docs.map((d: FirebaseFirestoreTypes.QueryDocumentSnapshot) => ({ id: d.id, ...d.data() }) as T), error: null }),
      (e) => setState({ loading: false, items: [], error: e.message }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

/** مستند واحد يتحدث تلقائيًا */
export function useDocLive<T>(path: string | null) {
  const [state, setState] = useState<{ loading: boolean; data: T | null }>({ loading: true, data: null });
  useEffect(() => {
    if (!path) return;
    return onSnapshot(
      doc(db, path),
      (s) => setState({ loading: false, data: s.exists() ? ({ id: s.id, ...s.data() } as T) : null }),
      () => setState({ loading: false, data: null }),
    );
  }, [path]);
  return state;
}

/** وقت حالي يتحدث كل ثانية (للعد التنازلي) */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
