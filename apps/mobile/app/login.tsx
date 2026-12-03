import { useState } from 'react';
import { Image, View } from 'react-native';
import { router } from 'expo-router';
import { authError, supabase } from '../src/supabase';
import { useCompany } from '../src/company';
import { VARIANT, staffEmail } from '../src/config';
import { normPhone } from '../src/labels';
import { otpSession } from '../src/otpSession';
import { C } from '../src/theme';
import { Button, Field, Icon, Note, Row, Screen, T } from '../src/ui';

export default function Login() {
  const company = useCompany();
  const [phone, setPhone] = useState('');
  const [empId, setEmpId] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode() {
    const p = normPhone(phone);
    if (!p) return setError('أدخل رقم جوال سعودي صحيح، مثال: 0512345678');
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.signInWithOtp({ phone: p });
      if (err) throw err;
      otpSession.phone = p;
      router.push('/otp');
    } catch (e) {
      setError(authError(e));
    } finally {
      setBusy(false);
    }
  }

  async function staffLogin() {
    if (!empId.trim() || !password) return setError('أدخل الرقم الوظيفي وكلمة المرور');
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email: staffEmail(empId), password });
      if (err) throw err;
      router.replace('/');
    } catch (e) {
      setError(authError(e));
    } finally {
      setBusy(false);
    }
  }

  const isCustomer = VARIANT === 'customer';
  return (
    <Screen
      bg={C.surface}
      footer={
        <Button
          title={isCustomer ? 'إرسال رمز التحقق' : 'دخول'}
          onPress={isCustomer ? sendCode : staffLogin}
          loading={busy}
        />
      }
    >
      <Row gap={12} style={{ marginTop: 8 }}>
        {company.logoUrl ? (
          <Image source={{ uri: company.logoUrl }} style={{ width: 56, height: 56, borderRadius: 14 }} resizeMode="contain" accessibilityLabel={`شعار ${company.nameAr}`} />
        ) : (
          <View style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="tool" size={26} color="#FFFFFF" />
          </View>
        )}
        <T v="h3">{company.nameAr}</T>
      </Row>
      <View style={{ gap: 6, marginTop: 20 }}>
        <T v="h1">تسجيل الدخول</T>
        <T v="body" color={C.muted}>
          {isCustomer ? 'سجّل برقم جوالك لتقديم بلاغات الصيانة ومتابعتها' : 'أدخل بيانات حسابك الوظيفي للوصول إلى مهامك'}
        </T>
      </View>

      {isCustomer ? (
        <Field
          label="رقم الجوال"
          icon="phone"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="05XXXXXXXX"
          maxLength={14}
          error={error}
          hint="سنرسل لك رمز تحقق برسالة نصية، دون كلمة مرور."
          autoFocus
        />
      ) : (
        <>
          <Field
            label="الرقم الوظيفي"
            icon="user"
            value={empId}
            onChangeText={setEmpId}
            placeholder="مثال: T-1024"
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <Field
            label="كلمة المرور"
            icon="lock"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPass}
            placeholder="أدخل كلمة المرور"
            error={error}
          />
          <Button title={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} variant="ghost" icon={showPass ? 'eye-off' : 'eye'} onPress={() => setShowPass(!showPass)} />
          <Note icon="help-circle" tone="gray" text="نسيت كلمة المرور؟ تواصل مع الإدارة لإعادة تعيينها." />
        </>
      )}
    </Screen>
  );
}
