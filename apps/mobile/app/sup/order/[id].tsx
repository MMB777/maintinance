import { Image, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { callPhone, openMaps, openUrl } from '../../../src/actions';
import { useDocLive, useNow } from '../../../src/hooks';
import { CATEGORY_LABEL, PREFERRED, fmtTime, localPhone, remaining, toDate } from '../../../src/labels';
import { C } from '../../../src/theme';
import type { WorkOrder } from '../../../src/types';
import { Avatar, Badge, Button, Card, Empty, Icon, IconButton, Loading, Note, Row, Screen, StatusBadge, T, Timeline } from '../../../src/ui';

export default function SupervisorOrder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow(1000);
  const { loading, data: o } = useDocLive<WorkOrder>(id ? `workOrders/${id}` : null);
  if (loading) return <Screen title="تفاصيل البلاغ"><Loading /></Screen>;
  if (!o) return <Screen title="تفاصيل البلاغ"><Empty text="البلاغ غير موجود" /></Screen>;

  const left = o.status === 'awaiting_acceptance' ? remaining(o.acceptDeadline, now) : null;
  const canDispatch = o.status === 'pending_dispatch' || o.status === 'awaiting_acceptance';

  return (
    <Screen
      title="تفاصيل البلاغ"
      subtitle={o.number}
      right={<StatusBadge order={o} now={now} />}
      footer={
        canDispatch ? (
          <Row gap={10}>
            <Button title="اتصال" icon="phone" variant="outline" style={{ flex: 1 }} onPress={() => callPhone(o.customerPhone)} />
            <Button
              title={o.status === 'pending_dispatch' ? 'توجيه فني' : 'إعادة التوجيه'}
              icon="send"
              style={{ flex: 1.4 }}
              onPress={() => router.push(`/sup/assign/${o.id}`)}
            />
          </Row>
        ) : undefined
      }
    >
      <Card style={{ gap: 8 }}>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          <Badge label={CATEGORY_LABEL[o.category]} />
          {o.priority === 'urgent' ? <Badge label="طارئ" tone="red" /> : null}
          <Badge label={o.source === 'phone' ? 'بلاغ هاتفي' : 'من تطبيق العميل'} />
        </Row>
        <T v="body">{o.description}</T>
        <T v="small">{`الموعد المفضل: ${PREFERRED[o.preferredTime] ?? ''} · استُلم ${fmtTime(toDate(o.createdAt))}`}</T>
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

      <Card style={{ gap: 12 }}>
        <Row gap={12}>
          <Avatar name={o.customerName} />
          <View style={{ flex: 1 }}>
            <T v="h3">{o.customerName}</T>
            <T v="small" style={{ writingDirection: 'ltr' }}>{localPhone(o.customerPhone)}</T>
          </View>
          <IconButton icon="phone" label="الاتصال بالعميل" onPress={() => callPhone(o.customerPhone)} />
          <IconButton icon="navigation" label="فتح الموقع في الخرائط" onPress={() => openMaps(o.location)} />
        </Row>
        <Row gap={6} style={{ alignItems: 'flex-start' }}>
          <Icon name="map-pin" size={16} color={C.muted} />
          <T v="small" style={{ flex: 1 }}>{`${o.location?.text ?? ''}${o.location?.lat != null ? ' · محدد عبر GPS' : ''}`}</T>
        </Row>
      </Card>

      {o.technicianName ? (
        <Card style={{ gap: 8 }}>
          <Row gap={12}>
            <Avatar name={o.technicianName} solid />
            <View style={{ flex: 1 }}>
              <T v="small">{o.status === 'awaiting_acceptance' ? 'وُجّه إلى' : 'الفني المسؤول'}</T>
              <T v="h3">{o.technicianName}</T>
            </View>
            {o.status === 'awaiting_acceptance' ? (
              <Badge label={left ? `متبقٍ ${left}` : 'انتهت المهلة'} tone={left ? 'orange' : 'red'} />
            ) : null}
          </Row>
          {o.status === 'awaiting_acceptance' && !left ? <Note icon="alert-circle" tone="red" text="انتهت مهلة القبول دون رد. أعد توجيه البلاغ لفني آخر." /> : null}
        </Card>
      ) : null}

      {o.declineHistory?.length ? (
        <Card style={{ gap: 6 }}>
          <T v="h3">اعتذارات سابقة</T>
          {o.declineHistory.map((d, i) => <T key={i} v="small">{`${d.name}: ${d.reason}`}</T>)}
        </Card>
      ) : null}

      <Card style={{ gap: 12 }}>
        <T v="h3">مسار البلاغ</T>
        <Timeline items={o.timeline} />
      </Card>
    </Screen>
  );
}
