import { useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { call } from '../../../src/fb';
import { useDocLive } from '../../../src/hooks';
import { AVAILABILITY, CATEGORY_LABEL } from '../../../src/labels';
import { useTechnicians } from '../../../src/queries';
import { C } from '../../../src/theme';
import type { Staff, WorkOrder } from '../../../src/types';
import { Avatar, Badge, Button, Card, Choice, Empty, Icon, Loading, Note, Row, Screen, SwitchRow, T } from '../../../src/ui';

const RANK = { available: 0, busy: 1, off: 2 } as const;

export default function Assign() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: o } = useDocLive<WorkOrder>(id ? `workOrders/${id}` : null);
  const { loading, items } = useTechnicians();
  const [onlySpecialists, setOnlySpecialists] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [minutes, setMinutes] = useState<'5' | '10' | '15' | '30'>('10');
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [busy, setBusy] = useState(false);

  const techs = useMemo(() => {
    const list = items.filter((t) => !onlySpecialists || !o || (t.specialties ?? []).includes(o.category));
    return [...list].sort((a, b) => RANK[a.availability ?? 'off'] - RANK[b.availability ?? 'off']);
  }, [items, onlySpecialists, o]);

  async function dispatch() {
    if (!selected || !o) return;
    setBusy(true);
    try {
      await call('dispatchOrder', { orderId: o.id, technicianId: selected, acceptMinutes: Number(minutes), notifyCustomer });
      Alert.alert('تم التوجيه', 'أُرسلت المهمة للفني، وستصلك إشعار عند رده.');
      router.back();
    } catch (e: any) {
      Alert.alert('تعذر التوجيه', e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      title="توجيه فني"
      footer={
        <>
          <Row gap={6} style={{ justifyContent: 'center' }}>
            <Icon name="bell" size={14} color={C.primary} />
            <T v="tiny">يصل للفني إشعار فوري، وله مهلة محددة للقبول أو الاعتذار</T>
          </Row>
          <Button title="توجيه المهمة للفني" onPress={dispatch} loading={busy} disabled={!selected} />
        </>
      }
    >
      {o ? (
        <Card style={{ gap: 4 }}>
          <Row gap={6}>
            <T v="tiny" style={{ writingDirection: 'ltr' }}>{o.number}</T>
            <View style={{ flex: 1 }} />
            {o.priority === 'urgent' ? <Badge label="طارئ" tone="red" /> : null}
          </Row>
          <T v="h3" numberOfLines={2}>{`${CATEGORY_LABEL[o.category]} — ${o.description}`}</T>
          <T v="small">{`${o.customerName} · ${o.location?.text ?? ''}`}</T>
        </Card>
      ) : null}

      <Choice
        columns={2}
        value={onlySpecialists ? 'spec' : 'all'}
        onChange={(v) => setOnlySpecialists(v === 'spec')}
        options={[
          { value: 'spec', label: o ? `فنيو ${CATEGORY_LABEL[o.category]}` : 'المتخصصون' },
          { value: 'all', label: 'كل الفنيين' },
        ]}
      />

      {loading ? <Loading /> : techs.length ? (
        techs.map((t: Staff) => {
          const on = selected === t.id;
          const av = AVAILABILITY[t.availability ?? 'off'];
          const declined = o?.declineHistory?.some((d) => d.technicianId === t.id);
          return (
            <Pressable
              key={t.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => setSelected(t.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: C.surface, borderWidth: on ? 2 : 1, borderColor: on ? C.primary : C.border }}
            >
              <Avatar name={t.name} />
              <View style={{ flex: 1, gap: 2 }}>
                <T v="h3">{t.name}</T>
                <T v="small">{(t.specialties ?? []).map((c) => CATEGORY_LABEL[c]).join('، ') || 'بدون تخصص محدد'}</T>
                {declined ? <T v="tiny" color={C.red}>اعتذر عن هذا البلاغ سابقًا</T> : null}
              </View>
              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                <Badge label={av.label} tone={av.tone} />
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 0 : 2, borderColor: C.borderStrong, backgroundColor: on ? C.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
                </View>
              </View>
            </Pressable>
          );
        })
      ) : (
        <Empty icon="users" text={onlySpecialists ? 'لا يوجد فني بهذا التخصص، اعرض كل الفنيين' : 'لا يوجد فنيون نشطون. أضفهم من لوحة الإدارة'} />
      )}

      <Card style={{ gap: 8 }}>
        <Choice
          label="مهلة قبول المهمة (دقائق)"
          columns={4}
          value={minutes}
          onChange={setMinutes}
          options={[{ value: '5', label: '5' }, { value: '10', label: '10' }, { value: '15', label: '15' }, { value: '30', label: '30' }]}
        />
        <SwitchRow label="إشعار العميل عند قبول الفني" value={notifyCustomer} onChange={setNotifyCustomer} />
      </Card>
      <Note icon="info" tone="gray" text="إذا لم يرد الفني خلال المهلة يعود البلاغ إلى قائمة «بانتظار التوجيه» تلقائيًا." />
    </Screen>
  );
}
