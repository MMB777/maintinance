import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { arrayUnion, doc, serverTimestamp, updateDoc } from '@react-native-firebase/firestore';
import { getDownloadURL, putFile, ref } from '@react-native-firebase/storage';
import { call, db, storage } from '../../src/fb';
import { useAuth } from '../../src/auth';
import { CATEGORIES, CATEGORY_ICON, CATEGORY_LABEL, PREFERRED } from '../../src/labels';
import { C } from '../../src/theme';
import type { Category, Photo, Preferred } from '../../src/types';
import { Button, Card, Choice, Field, Icon, Row, Screen, SwitchRow, T } from '../../src/ui';

const MAX_PHOTOS = 4;

export default function NewReport() {
  const { user, customer } = useAuth();
  const [category, setCategory] = useState<Category | null>(null);
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [urgent, setUrgent] = useState(false);
  const [preferred, setPreferred] = useState<Preferred>('asap');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function locate() {
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        Alert.alert('الموقع', 'اسمح للتطبيق بالوصول للموقع، أو اكتب العنوان يدويًا.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setCoords({ lat, lng });
      try {
        const [g] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        const parts = [g?.district, g?.street, g?.streetNumber, g?.city].filter(Boolean);
        if (parts.length && !address.trim()) setAddress(parts.join('، '));
      } catch {
        // العنوان النصي اختياري
      }
    } catch {
      Alert.alert('الموقع', 'تعذر تحديد موقعك، تأكد من تشغيل GPS.');
    } finally {
      setLocating(false);
    }
  }

  async function addPhoto(source: 'camera' | 'library') {
    const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5 };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets?.[0] || !user) return;
    setUploading(true);
    try {
      const path = `uploads/${user.uid}/${Date.now()}.jpg`;
      const r = ref(storage, path);
      await putFile(r, res.assets[0].uri, { contentType: 'image/jpeg' });
      const url = await getDownloadURL(r);
      setPhotos((p) => [...p, { path, url }]);
    } catch {
      Alert.alert('الصور', 'تعذر رفع الصورة، حاول مرة أخرى.');
    } finally {
      setUploading(false);
    }
  }

  function pickPhoto() {
    Alert.alert('إضافة صورة', '', [
      { text: 'الكاميرا', onPress: () => addPhoto('camera') },
      { text: 'المعرض', onPress: () => addPhoto('library') },
      { text: 'إلغاء', style: 'cancel' },
    ]);
  }

  async function submit() {
    if (!category) return setError('اختر نوع الخدمة');
    if (description.trim().length < 5) return setError('اكتب وصفًا مختصرًا للمشكلة');
    if (!address.trim()) return setError('حدّد موقع الخدمة أو اكتب العنوان');
    setError(null);
    setBusy(true);
    try {
      const res = await call<{ id: string; number: string }>('submitReport', {
        category,
        description: description.trim(),
        priority: urgent ? 'urgent' : 'normal',
        preferredTime: preferred,
        location: { text: address.trim(), lat: coords?.lat ?? null, lng: coords?.lng ?? null },
        photos,
      });
      // حفظ العنوان لاستخدامه لاحقًا
      if (customer && !customer.addresses?.some((a) => a.text === address.trim()) && (customer.addresses?.length ?? 0) < 5) {
        updateDoc(doc(db, 'customers', customer.id), {
          addresses: arrayUnion({ label: 'عنوان', text: address.trim(), lat: coords?.lat ?? null, lng: coords?.lng ?? null }),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      router.replace({ pathname: '/customer/report-sent', params: res });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title="بلاغ صيانة جديد" footer={<Button title="إرسال البلاغ" onPress={submit} loading={busy} disabled={uploading} />}>
      <Choice
        label="نوع الخدمة"
        columns={4}
        value={category}
        onChange={setCategory}
        options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c], icon: CATEGORY_ICON[c] }))}
      />
      <Field
        label="صف المشكلة"
        multiline
        value={description}
        onChangeText={setDescription}
        maxLength={1000}
        placeholder="مثال: المكيف يعمل لكن لا يبرد، وصوت مرتفع من الوحدة الخارجية"
      />

      <View style={{ gap: 8 }}>
        <T v="label">موقع الخدمة</T>
        <Card style={{ gap: 10 }}>
          <Button
            title={coords ? 'تم تحديد موقعك · تحديث' : 'تحديد موقعي الحالي'}
            icon="navigation"
            variant={coords ? 'outline' : 'primary'}
            onPress={locate}
            loading={locating}
          />
          {customer?.addresses?.length ? (
            <Row gap={8} style={{ flexWrap: 'wrap' }}>
              {customer.addresses.map((a, i) => (
                <Pressable
                  key={i}
                  onPress={() => {
                    setAddress(a.text);
                    setCoords(a.lat != null && a.lng != null ? { lat: a.lat, lng: a.lng } : null);
                  }}
                  style={{ paddingHorizontal: 12, height: 36, borderRadius: 999, borderWidth: 1, borderColor: C.border, justifyContent: 'center' }}
                >
                  <T v="small" numberOfLines={1}>{a.text}</T>
                </Pressable>
              ))}
            </Row>
          ) : null}
          <Field label="العنوان" icon="map-pin" value={address} onChangeText={setAddress} placeholder="الحي، الشارع، رقم المبنى" />
        </Card>
      </View>

      <Card>
        <SwitchRow icon="alert-triangle" label="حالة طارئة" hint="مثل تسريب مياه كبير أو انقطاع الكهرباء" value={urgent} onChange={setUrgent} />
      </Card>

      <Choice
        label="الوقت المناسب للزيارة"
        columns={2}
        value={preferred}
        onChange={setPreferred}
        options={(Object.keys(PREFERRED) as Preferred[]).map((p) => ({ value: p, label: PREFERRED[p] }))}
      />

      <View style={{ gap: 8 }}>
        <T v="label">صور المشكلة (اختياري)</T>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {photos.map((p) => (
            <Pressable
              key={p.path}
              accessibilityLabel="حذف الصورة"
              onLongPress={() => setPhotos((list) => list.filter((x) => x.path !== p.path))}
            >
              <Image source={{ uri: p.url }} style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: C.divider }} />
            </Pressable>
          ))}
          {photos.length < MAX_PHOTOS ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="إضافة صورة"
              onPress={pickPhoto}
              disabled={uploading}
              style={{ width: 72, height: 72, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.faint, alignItems: 'center', justifyContent: 'center', gap: 2 }}
            >
              {uploading ? <ActivityIndicator color={C.primary} /> : <Icon name="camera" size={22} color={C.primary} />}
              <T v="tiny" color={C.primary}>إضافة</T>
            </Pressable>
          ) : null}
        </Row>
        {photos.length ? <T v="tiny">اضغط مطولًا على الصورة لحذفها</T> : null}
      </View>

      {error ? <T v="label" color={C.red}>{error}</T> : null}
    </Screen>
  );
}
