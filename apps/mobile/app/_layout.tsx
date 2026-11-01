import { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  getInitialNotification, getMessaging, onNotificationOpenedApp, setBackgroundMessageHandler,
  type FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import { AuthProvider, useAuth } from '../src/auth';
import { CompanyProvider } from '../src/company';
import { C } from '../src/theme';

// الإشعارات في الخلفية يعرضها النظام تلقائيًا
setBackgroundMessageHandler(getMessaging(), async () => {});

/** فتح البلاغ المرتبط عند الضغط على الإشعار */
function NotificationRouter() {
  const { ready, role } = useAuth();
  useEffect(() => {
    if (!ready || !role) return;
    const open = (m: FirebaseMessagingTypes.RemoteMessage | null) => {
      const id = m?.data?.orderId;
      if (typeof id !== 'string') return;
      if (role === 'customer') router.push(`/customer/order/${id}`);
      else if (role === 'technician') router.push(`/tech/job/${id}`);
      else router.push(`/sup/order/${id}`);
    };
    getInitialNotification(getMessaging()).then(open);
    return onNotificationOpenedApp(getMessaging(), open);
  }, [ready, role]);
  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <CompanyProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />
          <NotificationRouter />
        </AuthProvider>
      </CompanyProvider>
    </SafeAreaProvider>
  );
}
