import { useState } from 'react';
import { router } from 'expo-router';
import { CATEGORIES, CATEGORY_ICON, CATEGORY_LABEL, PREFERRED, normPhone } from '../../src/labels';
import { C } from '../../src/theme';
import type { Category, Preferred } from '../../src/types';
import { Button, Card, Choice, Field, Screen, SwitchRow, T } from '../../src/ui';
import { rpc } from '../../src/supabase';

/** بلاغ هاتفي يسجله المشرف نيابة عن العميل */
export default function NewOrder() {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [preferred, setPreferred] = useState<Preferred>('asap');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const p = normPhone(phone);
    if (!p) return setError('رقم جوال العميل غير صحيح');
    if (name.trim().length < 2) return setError('أدخل اسم العميل');
    if (!category) return setError('اختر نوع الخدمة');
    if (description.trim().length < 5) return setError('اكتب وصف المشكلة');
    if (!address.trim()) return setError('أدخل العنوان');
    setError(null);
    setBusy(true);
    try {
      const res = await rpc<{ id: string }>('submit_report', { p: {
        customer: { phone: p, name: name.trim() },
        category,
        description: description.trim(),
        priority: urgent ? 'urgent' : 'normal',
        preferredTime: preferred,
        location: { text: address.trim(), lat: null, lng: null },
        photos: [],
      } });
      router.replace(`/sup/assign/${res.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title="بلاغ هاتفي جديد" footer={<Button title="حفظ ومتابعة لتوجيه فني" onPress={save} loading={busy} />}>
      <Card style={{ gap: 12 }}>
        <Field label="جوال العميل" icon="phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="05XXXXXXXX" />
        <Field label="اسم العميل" icon="user" value={name} onChangeText={setName} />
      </Card>
      <Choice
        label="نوع الخدمة"
        columns={4}
        value={category}
        onChange={setCategory}
        options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c], icon: CATEGORY_ICON[c] }))}
      />
      <Field label="وصف المشكلة" multiline value={description} onChangeText={setDescription} maxLength={1000} />
      <Field label="العنوان" icon="map-pin" value={address} onChangeText={setAddress} placeholder="الحي، الشارع، رقم المبنى" />
      <Card>
        <SwitchRow icon="alert-triangle" label="حالة طارئة" value={urgent} onChange={setUrgent} />
      </Card>
      <Choice
        label="الموعد المفضل"
        columns={2}
        value={preferred}
        onChange={setPreferred}
        options={(Object.keys(PREFERRED) as Preferred[]).map((p) => ({ value: p, label: PREFERRED[p] }))}
      />
      {error ? <T v="label" color={C.red}>{error}</T> : null}
    </Screen>
  );
}
