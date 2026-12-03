import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { callPhone, openMaps, openUrl } from '../../../src/actions';
import { say } from '../../../src/dialog';
import { useNow } from '../../../src/hooks';
import { useOrder } from '../../../src/queries';
import { notify, rpc } from '../../../src/supabase';
import { CATEGORY_LABEL, PREFERRED, localPhone, remaining } from '../../../src/labels';
import { C } from '../../../src/theme';
import { Avatar, Badge, Button, Card, Choice, Empty, Icon, IconButton, Loading, Note, Row, Screen, T, Timeline } from '../../../src/ui';

const REASONS = ['بعيد عن الموقع', 'مشغول بمهمة أخرى', 'خارج تخصصي', 'ظرف طارئ'];

export default function TechJob() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow(1000);
  const { loading, data: o } = useOrder(id);
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState<string | null>(null);

  if (loading) return <Screen title="المهمة"><Loading /></Screen>;
  if (!o) return <Screen title="المهمة"><Empty text="المهمة لم تعد موجهة إليك" /></Screen>;

  const waiting = o.status === 'awaiting_acceptance';
  const left = waiting ? remaining(o.acceptDeadline, now) : null;
  const accepted = !waiting && o.status !== 'pending_dispatch';

  async function respond(accept: boolean, reason = '') {
    setBusy(accept ? 'accept' : 'decline');
    try {
      const r = await rpc<string>('respond_to_order', { p_order: o!.id, p_accept: accept, p_reason: reason });
      notify(o!.id);
      if (r === 'declined') say('تم إبلاغ المشرف باعتذارك');
      else if (r === 'expired') say('انتهت مهلة القبول', 'أُعيدت المهمة للمشرف لتوجيهها لفني آخر.');
    } catch (e: any) {
      say('تعذر إرسال الرد', e.message);
    } finally {
      setBusy(null);
    }
  }


  return (
    <Screen
      title={waiting ? 'مهمة جديدة' : 'تفاصيل المهمة'}
      subtitle={o.number}
      right={waiting ? <Badge label={left ? `للرد ${left}` : 'انتهت المهلة'} tone={left ? 'orange' : 'red'} /> : undefined}
      footer={
        waiting && left ? (
          <Row gap={10}>
            {declining ? (
              <>
                <Button title="تراجع" variant="outline" style={{ flex: 1 }} onPress={() => setDeclining(false)} disabled={!!busy} />
                <Button title="تأكيد الاعتذار" variant="danger" style={{ flex: 2 }} onPress={() => reason && respond(false, reason)} loading={busy === 'decline'} disabled={!reason || !!busy} />
              </>
            ) : (
              <>
                <Button title="اعتذار" variant="danger" style={{ flex: 1 }} onPress={() => setDeclining(true)} disabled={!!busy} />
                <Button title="قبول المهمة" icon="check" style={{ flex: 2 }} onPress={() => respond(true)} loading={busy === 'accept'} disabled={!!busy} />
              </>
            )}
          </Row>
        ) : accepted ? (
          <Row gap={10}>
            <Button title="اتصال بالعميل" icon="phone" variant="outline" style={{ flex: 1 }} onPress={() => callPhone(o.customerPhone)} />
            <Button title="الاتجاهات" icon="navigation" style={{ flex: 1 }} onPress={() => openMaps(o.location, true)} />
          </Row>
        ) : undefined
      }
    >
      {o.supervisorName ? (
        <Note icon="user" text={`وجّهك المشرف ${o.supervisorName}`} />
      ) : null}
      {waiting && !left ? <Note icon="alert-circle" tone="red" text="انتهت مهلة القبول، وسيعيد المشرف توجيه البلاغ." /> : null}
      {waiting && left && declining ? (
        <Card style={{ gap: 8 }}>
          <Choice label="سبب الاعتذار (يصل للمشرف)" columns={2} value={reason} onChange={setReason} options={REASONS.map((r) => ({ value: r, label: r }))} />
        </Card>
      ) : null}

      <Card style={{ gap: 8 }}>
        <Row gap={6}>
          <Badge label={CATEGORY_LABEL[o.category]} />
          {o.priority === 'urgent' ? <Badge label="طارئ" tone="red" /> : null}
        </Row>
        <T v="h3">{o.description}</T>
        <T v="small">{`الموعد المفضل: ${PREFERRED[o.preferredTime] ?? ''}`}</T>
        {o.photos?.length ? (
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {o.photos.map((p) => (
              <Pressable key={p.path} onPress={() => openUrl(p.url)} accessibilityLabel="عرض الصورة">
                <Image source={{ uri: p.url }} style={{ width: 64, height: 64, borderRadius: 10, backgroundColor: C.divider }} />
              </Pressable>
            ))}
          </Row>
        ) : null}
      </Card>

      <Card style={{ gap: 10 }}>
        <Row gap={12}>
          <Avatar name={o.customerName} />
          <View style={{ flex: 1 }}>
            <T v="h3">{o.customerName}</T>
            <T v="small">{accepted ? localPhone(o.customerPhone) : 'تظهر بيانات التواصل بعد القبول'}</T>
          </View>
          {accepted ? <IconButton icon="phone" label="الاتصال بالعميل" onPress={() => callPhone(o.customerPhone)} /> : null}
        </Row>
        <Row gap={6} style={{ alignItems: 'flex-start' }}>
          <Icon name="map-pin" size={16} color={C.muted} />
          <T v="small" style={{ flex: 1 }}>{o.location?.text ?? ''}</T>
        </Row>
        {accepted ? <Button title="فتح الموقع في الخرائط" icon="map" variant="outline" onPress={() => openMaps(o.location)} /> : null}
      </Card>

      {waiting ? (
        <Note icon="navigation" tone="blue" text="عند القبول سيُشارَك موقعك مع المشرف والعميل حتى وصولك، ثم مع المشرف أثناء عودتك لنقطة الانطلاق (المرحلة الثانية)." />
      ) : accepted ? (
        <Note icon="info" tone="gray" text="تتبع الطريق وتنفيذ العمل والمواد والتوقيع والفاتورة تُضاف في المرحلتين الثانية والثالثة." />
      ) : null}

      <Card style={{ gap: 12 }}>
        <T v="h3">مسار المهمة</T>
        <Timeline items={o.timeline} />
      </Card>
    </Screen>
  );
}
