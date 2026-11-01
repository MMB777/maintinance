import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/auth';
import { C } from '../../src/theme';

export default function CustomerLayout() {
  const { ready, user, role } = useAuth();
  if (ready && (!user || role !== 'customer')) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />;
}
