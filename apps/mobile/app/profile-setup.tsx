import { useState } from 'react';
import { router } from 'expo-router';
import { doc, serverTimestamp, setDoc } from '@react-native-firebase/firestore';
import { db } from '../src/fb';
import { useAuth } from '../src/auth';
import { useCompany } from '../src/company';
import { C } from '../src/theme';
import { Button, Choice, Field, Screen, T } from '../src/ui';

/** أول دخول للعميل: الاسم ونوع الحساب */
export default function ProfileSetup() {
  const { user } = useAuth();
  const company = useCompany();
  const [name, setName] = useState('');
  const [type, setType] = useState<'individual' | 'company'>('individual');
  const [vat, setVat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const n = name.trim();
    if (n.length < 2) return setError('أدخل اسمك');
    if (type === 'company' && vat && !/^3\d{13}3$/.test(vat)) return setError('الرقم الضريبي 15 رقمًا يبدأ وينتهي بالرقم 3');
    if (!user?.phoneNumber) return;
    setBusy(true);
    try {
      await setDoc(doc(db, 'customers', user.phoneNumber), {
        phone: user.phoneNumber,
        name: n,
        type,
        vatNumber: type === 'company' ? vat : '',
        addresses: [],
        fcmTokens: [],
        source: 'app',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      router.replace('/customer/home');
    } catch {
      setError('تعذر الحفظ، تحقق من الإنترنت');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title="مرحبًا بك" back={false} bg={C.surface} footer={<Button title="متابعة" onPress={save} loading={busy} />}>
      <T v="body" color={C.muted}>{`أكمل بياناتك لتبدأ استخدام خدمات ${company.nameAr}`}</T>
      <Field label={type === 'company' ? 'اسم المنشأة' : 'الاسم'} icon="user" value={name} onChangeText={setName} placeholder="الاسم كما يظهر في الفاتورة" />
      <Choice
        label="نوع الحساب"
        columns={2}
        value={type}
        onChange={setType}
        options={[{ value: 'individual', label: 'فرد' }, { value: 'company', label: 'منشأة' }]}
      />
      {type === 'company' ? (
        <Field label="الرقم الضريبي (اختياري)" icon="hash" value={vat} onChangeText={setVat} keyboardType="number-pad" maxLength={15} placeholder="3XXXXXXXXXXXXX3" />
      ) : null}
      {error ? <T v="small" color={C.red}>{error}</T> : null}
    </Screen>
  );
}
