import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/auth';
import { CompanyProvider } from '../src/company';
import { onNotificationOpen } from '../src/push';
import { C } from '../src/theme';

// المتصفح: اتجاه عربي من اليمين لليسار
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = 'ar';
}

/** فتح البلاغ المرتبط عند الضغط على الإشعار */
function NotificationRouter() {
  const { ready, role } = useAuth();
  useEffect(() => {
    if (!ready || !role) return;
    return onNotificationOpen((id) => {
      if (role === 'customer') router.push(`/customer/order/${id}`);
      else if (role === 'technician') router.push(`/tech/job/${id}`);
      else router.push(`/sup/order/${id}`);
    });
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
