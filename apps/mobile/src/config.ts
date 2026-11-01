import Constants from 'expo-constants';

export type Variant = 'customer' | 'staff';
export const VARIANT: Variant = Constants.expoConfig?.extra?.variant === 'staff' ? 'staff' : 'customer';

// يجب أن تطابق منطقة دوال الخادم (firebase/functions/src/index.ts)
export const FUNCTIONS_REGION = 'me-central2';

// حسابات الموظفين تُنشأ من لوحة الإدارة بالرقم الوظيفي
export const STAFF_EMAIL_DOMAIN = 'staff.local';
export const staffEmail = (empId: string) => `${empId.trim().toLowerCase()}@${STAFF_EMAIL_DOMAIN}`;

export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
