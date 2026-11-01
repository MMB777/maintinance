import { Alert, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { doc, serverTimestamp, updateDoc } from '@react-native-firebase/firestore';
import { db } from '../../../src/fb';
import { useAuth } from '../../../src/auth';
import { useNow } from '../../../src/hooks';
import { AVAILABILITY, OPEN_STATUSES, remaining } from '../../../src/labels';
import { useTechOrders } from '../../../src/queries';
import { C } from '../../../src/theme';
import { Avatar, Badge, Empty, Loading, OrderCard, Row, Section, SwitchRow, T } from '../../../src/ui';

export default function TechHome() {
  const { staff, user } = useAuth();
  const now = useNow(1000);
  const { loading, items } = useTechOrders(user?.uid);
  const waiting = items.filter((o) => o.status === 'awaiting_acceptance' && remaining(o.acceptDeadline, now));
  const active = items.filter((o) => OPEN_STATUSES.includes(o.status) && o.status !== 'awaiting_acceptance' && o.status !== 'pending_dispatch');
  const done = items.filter((o) => !OPEN_STATUSES.includes(o.status)).slice(0, 5);
  const av = AVAILABILITY[staff?.availability ?? 'off'];

  async function toggle(v: boolean) {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'staff', user.uid), { availability: v ? 'available' : 'off', updatedAt: serverTimestamp() });
    } catch {
      Alert.alert('تعذر تحديث الحالة');
    }
  }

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
            <Badge label={av.label} tone={av.tone} />
          </Row>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 12 }}>
            <SwitchRow
              label="متاح لاستلام المهام"
              hint={staff?.availability === 'busy' ? 'لديك مهمة جارية' : undefined}
              value={staff?.availability !== 'off'}
              onChange={toggle}
            />
          </View>
        </View>

        <View style={{ padding: 16, gap: 18 }}>
          {loading ? <Loading /> : (
            <>
              <Section title="مهام بانتظار ردك">
                {waiting.length ? (
                  waiting.map((o) => <OrderCard key={o.id} order={o} now={now} highlight onPress={() => router.push(`/tech/job/${o.id}`)} />)
                ) : (
                  <Empty icon="bell-off" text="لا توجد مهام جديدة الآن" />
                )}
              </Section>
              {active.length ? (
                <Section title="مهامي الجارية">
                  {active.map((o) => <OrderCard key={o.id} order={o} now={now} onPress={() => router.push(`/tech/job/${o.id}`)} />)}
                </Section>
              ) : null}
              {done.length ? (
                <Section title="مهام سابقة">
                  {done.map((o) => <OrderCard key={o.id} order={o} onPress={() => router.push(`/tech/job/${o.id}`)} />)}
                </Section>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
