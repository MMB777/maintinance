import { useEffect, useState } from 'react';
import { onSnapshot, type Query } from 'firebase/firestore';

export function useCol<T>(make: () => Query, deps: unknown[] = []) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(
    () =>
      onSnapshot(
        make(),
        (s) => {
          setItems(s.docs.map((d) => ({ id: d.id, ...d.data() }) as T));
          setLoading(false);
        },
        () => setLoading(false),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps,
  );
  return { items, loading };
}
