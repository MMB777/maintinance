import { useEffect, useState } from 'react';
import { supabase } from './sb';

let seq = 0;

/** جدول يتحدث تلقائيًا عند أي تغيير */
export function useTable<T>(table: string, fetcher: () => Promise<T[]>, deps: unknown[] = []) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () =>
      fetcher()
        .then((x) => alive && setItems(x))
        .catch(() => {})
        .finally(() => alive && setLoading(false));
    load();
    const ch = supabase
      .channel(`admin-${table}-${++seq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        clearTimeout(timer);
        timer = setTimeout(load, 300);
      })
      .subscribe();
    return () => {
      alive = false;
      clearTimeout(timer);
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { items, loading };
}
