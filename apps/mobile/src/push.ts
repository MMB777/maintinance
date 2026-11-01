import { Alert, PermissionsAndroid, Platform } from 'react-native';
import {
  getMessaging, getToken, onMessage, onTokenRefresh, requestPermission,
} from '@react-native-firebase/messaging';
import { arrayRemove, arrayUnion, doc, serverTimestamp, updateDoc } from '@react-native-firebase/firestore';
import { db } from './fb';

export type PushTarget = { col: 'staff' | 'customers'; id: string };

/** تسجيل الجهاز لاستقبال الإشعارات وحفظ رمزه في ملف المستخدم */
export async function registerPush(target: PushTarget): Promise<(() => void) | undefined> {
  try {
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS');
    }
    const m = getMessaging();
    await requestPermission(m);
    const save = (token: string) =>
      updateDoc(doc(db, target.col, target.id), { fcmTokens: arrayUnion(token), updatedAt: serverTimestamp() }).catch(() => {});
    await save(await getToken(m));
    return onTokenRefresh(m, save);
  } catch {
    return undefined;
  }
}

/** إزالة رمز الجهاز عند تسجيل الخروج حتى لا تصل إشعارات لجهاز مشترك */
export async function unregisterPush(target: PushTarget) {
  try {
    const token = await getToken(getMessaging());
    await updateDoc(doc(db, target.col, target.id), { fcmTokens: arrayRemove(token) });
  } catch {
    // تجاهل
  }
}

/** عرض الإشعار داخل التطبيق إذا وصل والتطبيق مفتوح */
export function listenForeground() {
  return onMessage(getMessaging(), async (msg) => {
    Alert.alert(msg.notification?.title ?? 'إشعار جديد', msg.notification?.body ?? '');
  });
}
