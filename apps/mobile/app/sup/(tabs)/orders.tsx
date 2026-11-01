import { useMemo, useState } from 'react';
import { Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useNow } from '../../../src/hooks';
import { STATUS } from '../../../src/labels';
import { useAllOrders } from '../../../src/queries';
import { C, font } from '../../../src/theme';
import type { OrderStatus } from '../../../src/types';
import { Empty, Field, Loading, OrderCard, Screen, T } from '../../../src/ui';

const FILTERS: { key: 'all' | OrderStatus; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'pending_dispatch', label: STATUS.pending_dispatch.label },
  { key: 'awaiting_acceptance', label: STATUS.awaiting_acceptance.label },
  { key: 'accepted', label: 'مقبولة' },
  { key: 'completed', label: 'مكتملة' },
];

export default function SupervisorOrders() {
  const now = useNow(1000);
  const { loading, items } = useAllOrders();
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const term = q.trim();
    return items.filter(
      (o) =>
        (filter === 'all' || o.status === filter) &&
        (!term || o.number.includes(term.toUpperCase()) || o.customerName.includes(term) || o.customerPhone.includes(term.replace(/^0/, ''))),
    );
  }, [items, filter, q]);

  return (
    <Screen title="البلاغات" back={false}>
      <Field label="بحث" icon="search" value={q} onChangeText={setQ} placeholder="رقم البلاغ أو اسم العميل أو الجوال" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map((f) => {
          const on = f.key === filter;
          const count = f.key === 'all' ? items.length : items.filter((o) => o.status === f.key).length;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              accessibilityState={{ selected: on }}
              style={{ height: 40, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', backgroundColor: on ? C.primary : C.surface, borderWidth: on ? 0 : 1, borderColor: C.border }}
            >
              <T v="label" color={on ? '#FFFFFF' : C.text} style={on ? font('text', 'bold') : undefined}>{`${f.label} · ${count}`}</T>
            </Pressable>
          );
        })}
      </ScrollView>
      {loading ? <Loading /> : list.length ? (
        list.map((o) => <OrderCard key={o.id} order={o} now={now} onPress={() => router.push(`/sup/order/${o.id}`)} />)
      ) : (
        <Empty text="لا توجد بلاغات مطابقة" />
      )}
    </Screen>
  );
}
