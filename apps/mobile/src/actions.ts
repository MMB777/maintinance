import { Linking } from 'react-native';
import type { Location } from './types';

export const callPhone = (phone: string | null | undefined) => {
  if (phone) Linking.openURL(`tel:${phone}`).catch(() => {});
};

/** فتح الموقع في خرائط Google (أو البحث بالعنوان إن لم تتوفر الإحداثيات) */
export const openMaps = (loc: Location | null | undefined, navigate = false) => {
  if (!loc) return;
  const target = loc.lat != null && loc.lng != null ? `${loc.lat},${loc.lng}` : encodeURIComponent(loc.text);
  const url = navigate
    ? `https://www.google.com/maps/dir/?api=1&destination=${target}`
    : `https://www.google.com/maps/search/?api=1&query=${target}`;
  Linking.openURL(url).catch(() => {});
};

export const openUrl = (url: string) => Linking.openURL(url).catch(() => {});
