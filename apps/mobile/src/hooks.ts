import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { friendly, supabase } from './supabase';

let seq = 0;

/**
 * قائمة تتحدث تلقائيًا: تُقرأ ثم يُعاد قراءتها عند أي تغيير على الجدول،
 * وعند عودة التطبيق للواجهة. قاعدة البيانات لا ترسل إلا ما يحق للمستخدم رؤيته.
 */
export function useLive<T>(table: string, fetcher: (() => Promise<T[]>) | null, deps: unknown[], filter?: string) {
  const [state, setState] = useState<{ loading: boolean; items: T[]; error: string | null }>({ loading: true, items: [], error: null });
  useEffect(() => {
    if (!fetcher) {
      setState({ loading: false, items: [], error: null });
      return;
    }
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () =>
      fetcher()
        .then((items) => alive && setState({ loading: false, items, error: null }))
        .catch((e) => alive && setState((s) => ({ ...s, loading: false, error: friendly(e) })));
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(load, 250);
    };
    load();
    const ch = supabase
      .channel(`live-${table}-${++seq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table, ...(filter ? { filter } : {}) }, later)
      .subscribe((status) => status === 'SUBSCRIBED' && later());
    const app = AppState.addEventListener('change', (s) => s === 'active' && later());
    return () => {
      alive = false;
      clearTimeout(timer);
      app.remove();
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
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
