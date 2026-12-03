import { PermissionsAndroid, Platform } from 'react-native';
import {
  getInitialNotification, getMessaging, getToken, onMessage, onNotificationOpenedApp, onTokenRefresh,
  requestPermission, setBackgroundMessageHandler, type FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import { say } from './dialog';
import { rpc } from './supabase';

// الإشعارات في الخلفية يعرضها النظام تلقائيًا
try {
  setBackgroundMessageHandler(getMessaging(), async () => {});
} catch {
  // الإشعارات غير مفعّلة في هذه النسخة
}

const save = (token: string) => rpc('set_push_token', { p_token: token, p_add: true }).catch(() => {});

/** تسجيل الجهاز لاستقبال الإشعارات وحفظ رمزه في ملف المستخدم */
export async function registerPush(): Promise<(() => void) | undefined> {
  try {
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS');
    }
    const m = getMessaging();
    await requestPermission(m);
    await save(await getToken(m));
    return onTokenRefresh(m, save);
  } catch {
    return undefined;
  }
}

/** إزالة رمز الجهاز عند تسجيل الخروج حتى لا تصل إشعارات لجهاز مشترك */
export async function unregisterPush() {
  try {
    const token = await getToken(getMessaging());
    await rpc('set_push_token', { p_token: token, p_add: false });
  } catch {
    // تجاهل
  }
}

/** عرض الإشعار داخل التطبيق إذا وصل والتطبيق مفتوح */
export function listenForeground(): () => void {
  try {
    return onMessage(getMessaging(), async (msg) => {
      say(msg.notification?.title ?? 'إشعار جديد', msg.notification?.body ?? '');
    });
  } catch {
    return () => {};
  }
}

/** فتح البلاغ المرتبط عند الضغط على الإشعار */
export function onNotificationOpen(open: (orderId: string) => void): () => void {
  try {
    const m = getMessaging();
    const handle = (msg: FirebaseMessagingTypes.RemoteMessage | null) => {
      const id = msg?.data?.orderId;
      if (typeof id === 'string') open(id);
    };
    getInitialNotification(m).then(handle, () => {});
    return onNotificationOpenedApp(m, handle);
  } catch {
    return () => {};
  }
}
