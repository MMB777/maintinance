import type { ConfigContext, ExpoConfig } from 'expo/config';
import fs from 'fs';
import path from 'path';

/**
 * تطبيقان من كود واحد:
 *   APP_VARIANT=customer → تطبيق العملاء
 *   APP_VARIANT=staff    → تطبيق الموظفين (فني + مشرف)
 */
const VARIANT = process.env.APP_VARIANT === 'staff' ? 'staff' : 'customer';
const IS_STAFF = VARIANT === 'staff';

// خطوط ثمانية: ضع ملفات OTF في assets/fonts وستُضمَّن تلقائيًا
const FONT_DIR = path.join(__dirname, 'assets', 'fonts');
const REQUIRED_FONTS = [
  'thmanyahserifdisplay-Bold',
  'thmanyahserifdisplay-Black',
  'thmanyahseriftext-Light',
  'thmanyahseriftext-Regular',
  'thmanyahseriftext-Medium',
  'thmanyahseriftext-Bold',
];
const fontFiles = fs.existsSync(FONT_DIR)
  ? fs.readdirSync(FONT_DIR).filter((f) => /\.(otf|ttf)$/i.test(f)).map((f) => path.join(FONT_DIR, f))
  : [];
const present = new Set(fontFiles.map((f) => path.basename(f).replace(/\.(otf|ttf)$/i, '')));
const fontsEmbedded = REQUIRED_FONTS.every((f) => present.has(f));

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: IS_STAFF ? (process.env.STAFF_APP_NAME ?? 'رازا - الموظفين') : (process.env.CUSTOMER_APP_NAME ?? 'رازا للصيانة'),
  slug: IS_STAFF ? 'maintenance-staff' : 'maintenance-customer',
  scheme: IS_STAFF ? 'maintstaff' : 'maintcustomer',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  web: { output: 'single', bundler: 'metro', name: IS_STAFF ? 'رازا - الموظفين' : 'رازا للصيانة' },
  android: {
    package: IS_STAFF ? 'com.mbilal.maintenance.staff' : 'com.mbilal.maintenance.customer',
    versionCode: 1,
    // ملف Firebase للإشعارات فقط (يُضاف من أسرار GitHub وقت البناء)
    googleServicesFile: './google-services.json',
    adaptiveIcon: { backgroundColor: '#0F5B52' },
    permissions: [
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.CAMERA',
      'android.permission.POST_NOTIFICATIONS',
    ],
    // تتبع الموقع في الخلفية يُضاف لتطبيق الموظفين في المرحلة الثانية فقط
    blockedPermissions: ['android.permission.ACCESS_BACKGROUND_LOCATION'],
  },
  plugins: [
    'expo-router',
    '@react-native-firebase/app',
    ['expo-build-properties', { ios: { useFrameworks: 'static' } }],
    ['expo-localization', { supportsRTL: true, forcesRTL: true }],
    [
      'expo-location',
      {
        locationWhenInUsePermission: 'نستخدم موقعك لتحديد مكان الخدمة بدقة',
        isAndroidBackgroundLocationEnabled: false,
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'لإرفاق صور المشكلة بالبلاغ',
        cameraPermission: 'لتصوير المشكلة وإرفاقها بالبلاغ',
      },
    ],
    ...(fontFiles.length ? [['expo-font', { fonts: fontFiles }] as [string, any]] : []),
  ],
  extra: { variant: VARIANT, fontsEmbedded },
});
