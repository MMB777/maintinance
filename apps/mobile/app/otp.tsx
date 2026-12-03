import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { authError, supabase } from '../src/supabase';
import { useAuth } from '../src/auth';
import { maskPhone } from '../src/labels';
import { otpSession } from '../src/otpSession';
import { C, font } from '../src/theme';
import { Button, Icon, Note, Row, Screen, T } from '../src/ui';

export default function Otp() {
  const { user } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(60);

  // بعد نجاح التحقق تنتقل الشاشة تلقائيًا
  useEffect(() => {
    if (user) router.replace('/');
  }, [user]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function confirm(value = code) {
    if (value.length !== 6) return setError('أدخل الرمز المكوّن من 6 أرقام');
    if (!otpSession.phone) return setError('ارجع وأدخل رقم الجوال');
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.verifyOtp({ phone: otpSession.phone, token: value, type: 'sms' });
      if (err) throw err;
      router.replace('/');
    } catch (e) {
      setError(authError(e));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError(null);
    try {
      const { error: err } = await supabase.auth.signInWithOtp({ phone: otpSession.phone });
      if (err) throw err;
      setWait(60);
    } catch (e) {
      setError(authError(e));
    }
  }

  return (
    <Screen title="رمز التحقق" bg={C.surface} footer={<Button title="تأكيد ومتابعة" onPress={() => confirm()} loading={busy} />}>
      <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="message-square" size={32} color={C.primary} />
      </View>
      <T v="h1">أدخل الرمز</T>
      <T v="body" color={C.muted}>{`أرسلنا رمزًا مكوّنًا من 6 أرقام إلى ${maskPhone(otpSession.phone)}`}</T>
      <TextInput
        value={code}
        onChangeText={(v) => {
          const d = v.replace(/\D/g, '').slice(0, 6);
          setCode(d);
          if (d.length === 6) confirm(d);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={6}
        autoFocus
        accessibilityLabel="رمز التحقق"
        placeholder="••••••"
        placeholderTextColor={C.faint}
        style={[font('display', 'bold'), {
          height: 68, borderWidth: 2, borderColor: error ? C.red : C.primary, borderRadius: 14,
          fontSize: 28, letterSpacing: 14, textAlign: 'center', color: C.text, writingDirection: 'ltr',
        }]}
      />
      {error ? <T v="small" color={C.red}>{error}</T> : null}
      <Row style={{ justifyContent: 'center' }}>
        {wait > 0 ? (
          <T v="small">{`إعادة الإرسال خلال ${wait} ثانية`}</T>
        ) : (
          <Pressable onPress={resend} hitSlop={10}>
            <T v="label" color={C.primary}>إعادة إرسال الرمز</T>
          </Pressable>
        )}
      </Row>
      <View style={{ flex: 1 }} />
      <Note icon="shield" text="لا تشارك رمز التحقق مع أي شخص. لن يطلبه منك موظفو الشركة أبدًا." />
    </Screen>
  );
}
