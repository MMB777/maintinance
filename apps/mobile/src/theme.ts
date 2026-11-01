import Constants from 'expo-constants';
import type { TextStyle } from 'react-native';

export const C = {
  primary: '#0F5B52',
  primaryDark: '#0A433C',
  primarySoft: '#E3EFEC',
  primaryOnDark: '#CFE3DF',
  primaryMid: '#24695F',
  bg: '#F3F5F4',
  surface: '#FFFFFF',
  border: '#DDE3E1',
  borderStrong: '#C9D2CF',
  divider: '#EEF2F1',
  text: '#13211E',
  muted: '#5A6864',
  faint: '#9AA8A4',
  blue: '#1F5FA8',
  blueSoft: '#E6EEF8',
  orange: '#9E440B',
  orangeDot: '#C2560F',
  orangeSoft: '#FBEBDD',
  red: '#B42318',
  redSoft: '#FDECEA',
  green: '#1E8A5B',
};

export type Tone = 'blue' | 'orange' | 'green' | 'red' | 'gray';
export const TONE: Record<Tone, { bg: string; fg: string }> = {
  blue: { bg: C.blueSoft, fg: C.blue },
  orange: { bg: C.orangeSoft, fg: C.orange },
  green: { bg: C.primarySoft, fg: C.primary },
  red: { bg: C.redSoft, fg: C.red },
  gray: { bg: C.divider, fg: C.text },
};

const embedded = Constants.expoConfig?.extra?.fontsEmbedded === true;
type Weight = 'light' | 'regular' | 'medium' | 'bold' | 'black';
const FILE: Record<Weight, string> = { light: 'Light', regular: 'Regular', medium: 'Medium', bold: 'Bold', black: 'Black' };
const NUM: Record<Weight, TextStyle['fontWeight']> = { light: '300', regular: '400', medium: '500', bold: '700', black: '900' };

/** خط ثمانية: display للعناوين والأرقام، text للنصوص. يرجع لخط النظام إذا لم تُضمَّن الملفات. */
export function font(kind: 'display' | 'text', weight: Weight): TextStyle {
  if (!embedded) return { fontWeight: NUM[weight] };
  return { fontFamily: `thmanyahserif${kind}-${FILE[weight]}` };
}
