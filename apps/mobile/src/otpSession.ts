import type { FirebaseAuthTypes } from '@react-native-firebase/auth';

/** جلسة رمز التحقق بين شاشة الدخول وشاشة الرمز */
export const otpSession: { phone: string; confirmation: FirebaseAuthTypes.ConfirmationResult | null } = {
  phone: '',
  confirmation: null,
};
