import { router } from 'expo-router';
import { useAuth } from '../../../src/auth';
import { useCustomerOrders } from '../../../src/queries';
import { Empty, Loading, OrderCard, Screen } from '../../../src/ui';

export default function CustomerReports() {
  const { user } = useAuth();
  const { loading, items } = useCustomerOrders(user?.phoneNumber);
  return (
    <Screen title="بلاغاتي" back={false}>
      {loading ? <Loading /> : items.length ? (
        items.map((o) => <OrderCard key={o.id} order={o} customer onPress={() => router.push(`/customer/order/${o.id}`)} />)
      ) : (
        <Empty text="لم تقدّم أي بلاغ بعد" />
      )}
    </Screen>
  );
}
