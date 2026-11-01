import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { C } from '../../src/theme';
import { Button, Card, Icon, Row, Screen, T } from '../../src/ui';

const STEPS = [
  'يراجع المشرف البلاغ ويوجّه فنيًا مناسبًا',
  'يقبل الفني المهمة ويصلك اسمه',
  'يتواصل معك الفني ويحضر إلى موقعك',
  'ينفّذ العمل، ثم توقّع وتستلم الفاتورة',
];

export default function ReportSent() {
  const { id, number } = useLocalSearchParams<{ id: string; number: string }>();
  return (
    <Screen
      back={false}
      bg={C.surface}
      footer={
        <>
          <Button title="متابعة البلاغ" onPress={() => router.replace(`/customer/order/${id}`)} />
          <Button title="العودة إلى الرئيسية" variant="outline" onPress={() => router.replace('/customer/home')} />
        </>
      }
    >
      <View style={{ alignItems: 'center', gap: 10, marginTop: 32 }}>
        <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={38} color="#FFFFFF" />
          </View>
        </View>
        <T v="h1" center>تم استلام بلاغك</T>
        <Row gap={6} style={{ backgroundColor: C.bg, borderRadius: 999, paddingHorizontal: 14, height: 36 }}>
          <T v="small">رقم البلاغ</T>
          <T v="label" style={{ writingDirection: 'ltr' }}>{number}</T>
        </Row>
        <T v="body" color={C.muted} center>سيراجع المشرف بلاغك ويوجّه أقرب فني متاح، وستصلك إشعارات بكل تحديث.</T>
      </View>
      <Card style={{ gap: 4 }}>
        <T v="h3">ماذا سيحدث بعد ذلك؟</T>
        {STEPS.map((s, i) => (
          <Row key={i} gap={12} style={{ minHeight: 46 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <T v="label" color={C.primary}>{String(i + 1)}</T>
            </View>
            <T v="body" style={{ flex: 1 }}>{s}</T>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
