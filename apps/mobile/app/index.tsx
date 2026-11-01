import { ActivityIndicator, Image, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../src/auth';
import { useCompany } from '../src/company';
import { APP_VERSION, VARIANT } from '../src/config';
import { C } from '../src/theme';
import { Button, Icon, T } from '../src/ui';

/** شاشة البداية + توجيه المستخدم حسب دوره */
export default function Index() {
  const { ready, user, role, customer, signOutApp } = useAuth();
  const company = useCompany();

  if (ready && user && role) {
    if (VARIANT === 'customer') {
      if (role === 'customer') return <Redirect href={customer ? '/customer/home' : '/profile-setup'} />;
    } else if (role === 'technician') {
      return <Redirect href="/tech/home" />;
    } else if (role === 'supervisor' || role === 'admin') {
      return <Redirect href="/sup/home" />;
    }
  }
  const wrongApp = ready && !!user && !!role;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.primary, paddingHorizontal: 24, paddingBottom: 24 }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 }}>
        <View style={{ width: 104, height: 104, borderRadius: 30, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {company.logoUrl ? (
            <Image source={{ uri: company.logoUrl }} style={{ width: 84, height: 84 }} resizeMode="contain" accessibilityLabel={company.nameAr} />
          ) : (
            <Icon name="tool" size={50} color={C.primary} />
          )}
        </View>
        <View style={{ gap: 6 }}>
          <T v="h1" color="#FFFFFF" center style={{ fontSize: 30, lineHeight: 42 }}>{company.nameAr}</T>
          <T v="body" color={C.primaryOnDark} center>{VARIANT === 'staff' ? 'تطبيق الفنيين والمشرفين' : company.tagline}</T>
        </View>
      </View>
      <View style={{ gap: 14 }}>
        {!ready ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : wrongApp ? (
          <>
            <T v="body" color="#FFFFFF" center>
              {VARIANT === 'customer' ? 'هذا الحساب لموظف، استخدم تطبيق الموظفين.' : 'هذا الحساب لعميل، استخدم تطبيق العملاء.'}
            </T>
            <Button title="تسجيل الخروج" variant="light" onPress={signOutApp} />
          </>
        ) : (
          <Button title="ابدأ" variant="light" onPress={() => router.push('/login')} />
        )}
        <T v="tiny" color={C.primaryOnDark} center>{`الإصدار ${APP_VERSION}`}</T>
      </View>
    </SafeAreaView>
  );
}
