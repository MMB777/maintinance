import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { doc, serverTimestamp, updateDoc } from '@react-native-firebase/firestore';
import { call, db } from './fb';
import { useAuth } from './auth';
import { useCompany } from './company';
import { APP_VERSION } from './config';
import { ROLE_LABEL, localPhone } from './labels';
import { C } from './theme';
import { Avatar, Button, Card, Field, InfoRow, Screen, T } from './ui';

export function AccountView() {
  const { role, staff, customer, user, signOutApp } = useAuth();
  const company = useCompany();
  const [name, setName] = useState(customer?.name ?? '');
  const [saving, setSaving] = useState(false);
  const displayName = staff?.name ?? customer?.name ?? '';

  async function saveName() {
    if (!customer || name.trim().length < 2) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'customers', customer.id), { name: name.trim(), updatedAt: serverTimestamp() });
      Alert.alert('تم الحفظ');
    } catch {
      Alert.alert('تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await signOutApp();
    router.replace('/');
  }

  function deleteAccount() {
    Alert.alert(
      'حذف الحساب',
      'سيُحذف حسابك وبياناتك الشخصية. تبقى البلاغات والفواتير السابقة محفوظة لدى الشركة لأنها سجلات نظامية.',
      [
        { text: 'تراجع', style: 'cancel' },
        {
          text: 'حذف نهائيًا',
          style: 'destructive',
          onPress: async () => {
            try {
              await call('deleteMyAccount', {});
              await signOutApp().catch(() => {});
              router.replace('/');
            } catch (e: any) {
              Alert.alert('تعذر الحذف', e.message);
            }
          },
        },
      ],
    );
  }

  return (
    <Screen title="حسابي" back={false}>
      <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 20 }}>
        <Avatar name={displayName || '؟'} size={64} solid />
        <T v="h2">{displayName}</T>
        <T v="small">{role ? ROLE_LABEL[role] : ''}</T>
      </Card>

      {customer ? (
        <Card style={{ gap: 12 }}>
          <Field label="الاسم" value={name} onChangeText={setName} icon="user" />
          <Button title="حفظ الاسم" variant="outline" onPress={saveName} loading={saving} disabled={name.trim() === customer.name} />
          <InfoRow label="رقم الجوال" value={localPhone(user?.phoneNumber)} ltr />
        </Card>
      ) : null}

      {staff ? (
        <Card style={{ gap: 4 }}>
          <InfoRow label="الرقم الوظيفي" value={staff.empId} ltr />
          <InfoRow label="الجوال" value={localPhone(staff.phone)} ltr />
        </Card>
      ) : null}

      <Card style={{ gap: 4 }}>
        <InfoRow label="الشركة" value={company.nameAr} />
        <InfoRow label="إصدار التطبيق" value={APP_VERSION} ltr />
      </Card>

      <View style={{ flex: 1 }} />
      <Button title="تسجيل الخروج" variant="outline" icon="log-out" onPress={logout} />
      {customer ? <Button title="حذف الحساب" variant="danger" onPress={deleteAccount} /> : null}
      <T v="tiny" center color={C.faint}>{company.nameEn}</T>
    </Screen>
  );
}
