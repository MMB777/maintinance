import { View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView } from 'react-native';
import { useAuth } from '../../../src/auth';
import { useCompany } from '../../../src/company';
import { OPEN_STATUSES } from '../../../src/labels';
import { useCustomerOrders } from '../../../src/queries';
import { C } from '../../../src/theme';
import { Avatar, Button, Empty, Loading, OrderCard, Row, Section, T } from '../../../src/ui';

export default function CustomerHome() {
  const { customer, user } = useAuth();
  const company = useCompany();
  const { loading, items } = useCustomerOrders(user?.phoneNumber);
  const open = items.filter((o) => OPEN_STATUSES.includes(o.status));
  const past = items.filter((o) => !OPEN_STATUSES.includes(o.status)).slice(0, 3);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ backgroundColor: C.primary, padding: 16, paddingTop: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, gap: 14 }}>
          <Row gap={12}>
            <Avatar name={customer?.name ?? ''} size={48} />
            <View style={{ flex: 1 }}>
              <T v="small" color={C.primaryOnDark}>أهلًا بك،</T>
              <T v="h2" color="#FFFFFF">{customer?.name ?? ''}</T>
            </View>
          </Row>
          <T v="body" color={C.primaryOnDark}>{`كيف نقدر نخدمك اليوم؟ — ${company.nameAr}`}</T>
          <Button title="تقديم بلاغ صيانة" icon="plus" variant="light" onPress={() => router.push('/customer/new-report')} />
        </View>

        <View style={{ padding: 16, gap: 18 }}>
          <Section title="بلاغات مفتوحة">
            {loading ? <Loading /> : open.length ? (
              open.map((o) => <OrderCard key={o.id} order={o} customer onPress={() => router.push(`/customer/order/${o.id}`)} />)
            ) : (
              <Empty icon="check-circle" text="لا توجد بلاغات مفتوحة" />
            )}
          </Section>
          {past.length ? (
            <Section title="بلاغات سابقة" action="عرض الكل" onAction={() => router.push('/customer/reports')}>
              {past.map((o) => <OrderCard key={o.id} order={o} customer onPress={() => router.push(`/customer/order/${o.id}`)} />)}
            </Section>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
