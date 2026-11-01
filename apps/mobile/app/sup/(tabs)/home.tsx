import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../src/auth';
import { useNow } from '../../../src/hooks';
import { ROLE_LABEL, fmtToday } from '../../../src/labels';
import { useAllOrders } from '../../../src/queries';
import { C } from '../../../src/theme';
import { Avatar, Button, Empty, Loading, OrderCard, Row, Section, T } from '../../../src/ui';

export default function SupervisorHome() {
  const { staff, role } = useAuth();
  const now = useNow(1000);
  const { loading, items } = useAllOrders();
  const pending = items.filter((o) => o.status === 'pending_dispatch');
  const awaiting = items.filter((o) => o.status === 'awaiting_acceptance');
  const accepted = items.filter((o) => o.status === 'accepted' || o.status === 'en_route');
  const open = (id: string) => router.push(`/sup/order/${id}`);

  const stats = [
    { n: pending.length, label: 'بانتظار التوجيه', color: C.blue },
    { n: awaiting.length, label: 'بانتظار القبول', color: C.orange },
    { n: accepted.length, label: 'قبِلها الفنيون', color: C.primary },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ backgroundColor: C.primary, padding: 16, paddingTop: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, gap: 14 }}>
          <Row gap={12}>
            <Avatar name={staff?.name ?? ''} size={48} />
            <View style={{ flex: 1 }}>
              <T v="small" color={C.primaryOnDark}>أهلًا بك،</T>
              <T v="h2" color="#FFFFFF">{staff?.name ?? ''}</T>
            </View>
          </Row>
          <T v="small" color={C.primaryOnDark}>{`${fmtToday()} · ${role ? ROLE_LABEL[role] : ''}`}</T>
          <Row gap={8}>
            {stats.map((s) => (
              <View key={s.label} style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 12 }}>
                <T v="num" color={s.color}>{String(s.n)}</T>
                <T v="tiny">{s.label}</T>
              </View>
            ))}
          </Row>
        </View>

        <View style={{ padding: 16, gap: 18 }}>
          <Row gap={10}>
            <Button title="بلاغ هاتفي" icon="phone" variant="outline" style={{ flex: 1 }} onPress={() => router.push('/sup/new-order')} />
            <Button title="كل البلاغات" icon="clipboard" variant="outline" style={{ flex: 1 }} onPress={() => router.push('/sup/orders')} />
          </Row>

          {loading ? <Loading /> : (
            <>
              <Section title={`بانتظار التوجيه (${pending.length})`}>
                {pending.length ? pending.map((o) => <OrderCard key={o.id} order={o} now={now} onPress={() => open(o.id)} />) : <Empty icon="check-circle" text="لا توجد بلاغات بانتظار التوجيه" />}
              </Section>
              {awaiting.length ? (
                <Section title={`بانتظار رد الفني (${awaiting.length})`}>
                  {awaiting.map((o) => <OrderCard key={o.id} order={o} now={now} onPress={() => open(o.id)} />)}
                </Section>
              ) : null}
              {accepted.length ? (
                <Section title={`قبِلها الفنيون (${accepted.length})`}>
                  {accepted.map((o) => <OrderCard key={o.id} order={o} now={now} onPress={() => open(o.id)} />)}
                </Section>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
