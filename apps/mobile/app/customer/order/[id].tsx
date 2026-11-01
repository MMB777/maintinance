import { Image, Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { callPhone, openUrl } from '../../../src/actions';
import { useDocLive } from '../../../src/hooks';
import { CATEGORY_LABEL, PREFERRED, fmtDate, fmtTime, toDate } from '../../../src/labels';
import { C } from '../../../src/theme';
import type { WorkOrder } from '../../../src/types';
import { Avatar, Card, Empty, IconButton, Loading, Note, Row, Screen, StatusBadge, T, Timeline } from '../../../src/ui';

const STEPS = ['الاستلام', 'التوجيه', 'قبول الفني', 'التنفيذ'];
function stepOf(o: WorkOrder) {
  if (o.status === 'pending_dispatch') return 1;
  if (o.status === 'awaiting_acceptance') return 2;
  if (o.status === 'accepted' || o.status === 'en_route') return 3;
  return 4;
}

export default function CustomerOrder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading, data: o } = useDocLive<WorkOrder>(id ? `workOrders/${id}` : null);
  if (loading) return <Screen title="تفاصيل البلاغ"><Loading /></Screen>;
  if (!o) return <Screen title="تفاصيل البلاغ"><Empty text="البلاغ غير موجود" /></Screen>;
  const step = stepOf(o);
  const created = toDate(o.createdAt);
  const hasTech = o.status !== 'pending_dispatch' && o.status !== 'awaiting_acceptance' && o.technicianName;

  return (
    <Screen title="تفاصيل البلاغ" subtitle={o.number} right={<StatusBadge order={o} customer />}>
      <Card style={{ gap: 12 }}>
        <Row style={{ alignItems: 'flex-start' }}>
          {STEPS.map((s, i) => {
            const done = i + 1 < step || (i + 1 === step && step === 4 && o.status !== 'in_progress');
            const current = i + 1 === step && !done;
            return (
              <View key={s} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View style={{
                  width: 22, height: 22, borderRadius: 11,
                  backgroundColor: done ? C.primary : C.surface,
                  borderWidth: done ? 0 : 2, borderColor: current ? C.orangeDot : C.borderStrong,
                }} />
                <T v="tiny" color={current ? C.orange : C.muted}>{s}</T>
              </View>
            );
          })}
        </Row>
      </Card>

      {hasTech ? (
        <Card style={{ gap: 10 }}>
          <Row gap={12}>
            <Avatar name={o.technicianName ?? ''} solid />
            <View style={{ flex: 1 }}>
              <T v="small">الفني المسؤول</T>
              <T v="h3">{o.technicianName}</T>
            </View>
            {o.technicianPhone ? <IconButton icon="phone" label="الاتصال بالفني" tone="solid" onPress={() => callPhone(o.technicianPhone)} /> : null}
          </Row>
          <Note icon="shield" text="لأمانك: تأكد من اسم الفني قبل فتح الباب." />
        </Card>
      ) : (
        <Note icon="clock" tone="blue" text="سيراجع المشرف بلاغك ويوجّه فنيًا مناسبًا، وستصلك إشعارات بكل تحديث." />
      )}

      <Card style={{ gap: 8 }}>
        <T v="h3">{CATEGORY_LABEL[o.category]}{o.priority === 'urgent' ? ' · طارئ' : ''}</T>
        <T v="body" color={C.muted}>{o.description}</T>
        <T v="small">{`الموقع: ${o.location?.text ?? ''}`}</T>
        <T v="small">{`الموعد المفضل: ${PREFERRED[o.preferredTime] ?? ''}`}</T>
        <T v="small">{`قُدّم في ${fmtDate(created)} · ${fmtTime(created)}`}</T>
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
        <T v="h3">مسار البلاغ</T>
        <Timeline items={o.timeline} customer />
      </Card>
    </Screen>
  );
}
