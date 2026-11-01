import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { C, TONE, font, type Tone } from './theme';
import { CATEGORY_LABEL, STATUS, TIMELINE_LABEL, fmtDate, fmtTime, fmtWhen, remaining, toDate } from './labels';
import type { OrderStatus, TimelineItem, WorkOrder } from './types';

export type IconName = ComponentProps<typeof Feather>['name'];
export const Icon = ({ name, size = 20, color = C.text }: { name: IconName; size?: number; color?: string }) => (
  <Feather name={name} size={size} color={color} />
);

// ───────────── النصوص ─────────────

const VARIANTS = {
  h1: { ...font('display', 'bold'), fontSize: 26, lineHeight: 36 },
  h2: { ...font('display', 'bold'), fontSize: 20, lineHeight: 30 },
  h3: { ...font('text', 'bold'), fontSize: 16, lineHeight: 24 },
  body: { ...font('text', 'regular'), fontSize: 15, lineHeight: 24 },
  label: { ...font('text', 'medium'), fontSize: 14, lineHeight: 22 },
  small: { ...font('text', 'regular'), fontSize: 13, lineHeight: 20 },
  tiny: { ...font('text', 'light'), fontSize: 12, lineHeight: 18 },
  num: { ...font('display', 'black'), fontSize: 26, lineHeight: 34 },
} satisfies Record<string, TextStyle>;

export function T({
  v = 'body', color, style, children, numberOfLines, center,
}: {
  v?: keyof typeof VARIANTS; color?: string; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number; center?: boolean;
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[VARIANTS[v], { color: color ?? (v === 'small' || v === 'tiny' ? C.muted : C.text), textAlign: center ? 'center' : undefined }, style]}
    >
      {children}
    </Text>
  );
}

// ───────────── الهيكل ─────────────

export function Screen({
  title, subtitle, back = true, right, footer, children, scroll = true, padded = true, bg = C.bg,
}: {
  title?: string; subtitle?: string; back?: boolean; right?: ReactNode; footer?: ReactNode;
  children: ReactNode; scroll?: boolean; padded?: boolean; bg?: string;
}) {
  const body = padded ? <View style={s.content}>{children}</View> : children;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top', 'bottom']}>
      {title ? (
        <View style={s.header}>
          {back ? (
            <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={() => router.back()} style={s.iconBtn} hitSlop={8}>
              <Icon name="arrow-right" size={24} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }}>
            <T v="h3" style={{ fontSize: 18 }}>{title}</T>
            {subtitle ? <T v="small">{subtitle}</T> : null}
          </View>
          {right}
        </View>
      ) : null}
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>{body}</ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{body}</View>
      )}
      {footer ? <View style={s.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export const Card = ({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) =>
  onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }, style]}>{children}</Pressable>
  ) : (
    <View style={[s.card, style]}>{children}</View>
  );

export const Row = ({ children, gap = 8, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
);

export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="h3" style={{ fontSize: 17 }}>{title}</T>
        {action ? (
          <Pressable onPress={onAction} hitSlop={10}>
            <T v="label" color={C.primary}>{action}</T>
          </Pressable>
        ) : null}
      </Row>
      {children}
    </View>
  );
}

// ───────────── العناصر ─────────────

export function Button({
  title, onPress, variant = 'primary', icon, loading, disabled, style,
}: {
  title: string; onPress?: () => void; variant?: 'primary' | 'outline' | 'danger' | 'ghost' | 'light';
  icon?: IconName; loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const v = {
    primary: { bg: C.primary, fg: '#FFFFFF', border: C.primary },
    outline: { bg: C.surface, fg: C.primary, border: C.primary },
    danger: { bg: C.surface, fg: C.red, border: C.border },
    ghost: { bg: 'transparent', fg: C.primary, border: 'transparent' },
    light: { bg: C.surface, fg: C.primary, border: C.surface },
  }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: v.bg, borderColor: v.border, opacity: off ? 0.55 : pressed ? 0.85 : 1 },
        variant === 'ghost' && { height: 44 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : icon ? <Icon name={icon} size={19} color={v.fg} /> : null}
      <T v="h3" color={v.fg}>{title}</T>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, tone = 'soft' }: { icon: IconName; label: string; onPress: () => void; tone?: 'soft' | 'solid' }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[s.iconBtn, { backgroundColor: tone === 'solid' ? C.primary : C.primarySoft }]}
    >
      <Icon name={icon} size={20} color={tone === 'solid' ? '#FFFFFF' : C.primary} />
    </Pressable>
  );
}

export const Badge = ({ label, tone = 'gray', dot }: { label: string; tone?: Tone; dot?: boolean }) => (
  <View style={[s.badge, { backgroundColor: TONE[tone].bg }]}>
    {dot ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: tone === 'orange' ? C.orangeDot : TONE[tone].fg }} /> : null}
    <T v="tiny" color={TONE[tone].fg} style={font('text', 'bold')}>{label}</T>
  </View>
);

export function StatusBadge({ order, customer, now }: { order: WorkOrder; customer?: boolean; now?: number }) {
  const st = STATUS[order.status as OrderStatus] ?? STATUS.pending_dispatch;
  if (!customer && order.status === 'awaiting_acceptance' && now !== undefined && !remaining(order.acceptDeadline, now)) {
    return <Badge label="انتهت مهلة القبول" tone="red" />;
  }
  return <Badge label={customer ? st.customer : st.label} tone={st.tone} dot={st.tone === 'orange'} />;
}

export function Field({
  label, icon, error, hint, style, ...input
}: TextInputProps & { label: string; icon?: IconName; error?: string | null; hint?: string }) {
  return (
    <View style={{ gap: 8 }}>
      <T v="label" style={font('text', 'bold')}>{label}</T>
      <View style={[s.input, input.multiline && { height: 96, alignItems: 'flex-start', paddingTop: 10 }, error ? { borderColor: C.red } : null]}>
        {icon ? <Icon name={icon} size={19} color={C.muted} /> : null}
        <TextInput
          placeholderTextColor={C.faint}
          style={[VARIANTS.body, { flex: 1, color: C.text, padding: 0 }, input.multiline && { height: '100%', textAlignVertical: 'top' }, style]}
          {...input}
        />
      </View>
      {error ? <T v="small" color={C.red}>{error}</T> : hint ? <T v="small">{hint}</T> : null}
    </View>
  );
}

export function Choice<V extends string>({
  label, options, value, onChange, columns = 3,
}: {
  label?: string; options: { value: V; label: string; icon?: IconName }[]; value: V | null; onChange: (v: V) => void; columns?: number;
}) {
  return (
    <View style={{ gap: 8 }}>
      {label ? <T v="label" style={font('text', 'bold')}>{label}</T> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(o.value)}
              style={[
                s.choice,
                { width: `${100 / columns - 2.5}%` as `${number}%`, borderColor: on ? C.primary : C.border, borderWidth: on ? 2 : 1, backgroundColor: on ? C.primarySoft : C.surface },
                o.icon ? { height: 76, flexDirection: 'column' } : null,
              ]}
            >
              {o.icon ? <Icon name={o.icon} size={22} color={on ? C.primary : C.muted} /> : null}
              <T v="label" color={on ? C.primary : C.text} style={on ? font('text', 'bold') : undefined}>{o.label}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function SwitchRow({ label, hint, value, onChange, icon }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; icon?: IconName }) {
  return (
    <Row gap={12} style={{ minHeight: 52 }}>
      {icon ? (
        <View style={[s.iconBtn, { backgroundColor: C.primarySoft, width: 40, height: 40 }]}>
          <Icon name={icon} size={19} color={C.primary} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <T v="label">{label}</T>
        {hint ? <T v="small">{hint}</T> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.primary, false: C.borderStrong }} thumbColor="#FFFFFF" accessibilityLabel={label} />
    </Row>
  );
}

export const Avatar = ({ name, size = 44, solid }: { name: string; size?: number; solid?: boolean }) => {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join(' ');
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: solid ? C.primary : C.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
      <T v="label" color={solid ? '#FFFFFF' : C.primary} style={font('text', 'bold')}>{initials}</T>
    </View>
  );
};

export const Empty = ({ icon = 'inbox', text }: { icon?: IconName; text: string }) => (
  <View style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
    <Icon name={icon} size={30} color={C.faint} />
    <T v="small" center>{text}</T>
  </View>
);

export const Loading = () => (
  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
    <ActivityIndicator color={C.primary} size="large" />
  </View>
);

export const Note = ({ icon = 'info', text, tone = 'green' }: { icon?: IconName; text: string; tone?: Tone }) => (
  <Row gap={10} style={{ alignItems: 'flex-start', padding: 12, borderRadius: 14, backgroundColor: TONE[tone].bg }}>
    <Icon name={icon} size={18} color={TONE[tone].fg} />
    <T v="small" color={tone === 'gray' ? C.muted : TONE[tone].fg} style={{ flex: 1 }}>{text}</T>
  </Row>
);

export const InfoRow = ({ label, value, ltr }: { label: string; value: string; ltr?: boolean }) => (
  <Row style={{ justifyContent: 'space-between', minHeight: 32 }}>
    <T v="small">{label}</T>
    <T v="label" style={[font('text', 'bold'), ltr ? { writingDirection: 'ltr' } : null]}>{value}</T>
  </Row>
);

// ───────────── البلاغات ─────────────

export function OrderCard({ order, onPress, customer, now, highlight }: { order: WorkOrder; onPress: () => void; customer?: boolean; now?: number; highlight?: boolean }) {
  const left = order.status === 'awaiting_acceptance' && now !== undefined ? remaining(order.acceptDeadline, now) : null;
  return (
    <Card onPress={onPress} style={[{ gap: 8 }, highlight && { borderColor: C.orangeDot, borderWidth: 2 }]}>
      <Row gap={6}>
        <T v="tiny" style={[font('text', 'bold'), { writingDirection: 'ltr' }]}>{order.number}</T>
        <View style={{ flex: 1 }} />
        {order.priority === 'urgent' ? <Badge label="طارئ" tone="red" /> : null}
        <StatusBadge order={order} customer={customer} now={now} />
      </Row>
      <T v="h3" numberOfLines={2}>{`${CATEGORY_LABEL[order.category]} — ${order.description}`}</T>
      <Row gap={14} style={{ flexWrap: 'wrap' }}>
        {!customer ? <Meta icon="user" text={order.customerName} /> : null}
        <Meta icon="map-pin" text={order.location?.text ?? ''} />
        <Meta icon="clock" text={left ? `متبقٍ ${left}` : fmtWhen(order.createdAt)} />
      </Row>
    </Card>
  );
}

const Meta = ({ icon, text }: { icon: IconName; text: string }) => (
  <Row gap={4} style={{ maxWidth: '100%' }}>
    <Icon name={icon} size={15} color={C.muted} />
    <T v="small" numberOfLines={1}>{text}</T>
  </Row>
);

export function Timeline({ items, customer }: { items: TimelineItem[]; customer?: boolean }) {
  const list = [...(items ?? [])]
    .filter((i) => !customer || i.type !== 'declined')
    .sort((a, b) => (toDate(a.at)?.getTime() ?? 0) - (toDate(b.at)?.getTime() ?? 0));
  return (
    <View>
      {list.map((i, idx) => {
        const d = toDate(i.at);
        const bad = i.type === 'declined' || i.type === 'expired';
        return (
          <Row key={idx} gap={12} style={{ alignItems: 'stretch' }}>
            <View style={{ alignItems: 'center', width: 24 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: bad ? C.redSoft : C.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={bad ? 'x' : 'check'} size={13} color={bad ? C.red : '#FFFFFF'} />
              </View>
              {idx < list.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: C.borderStrong, minHeight: 14 }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: 12 }}>
              <T v="label" style={font('text', 'bold')}>{TIMELINE_LABEL[i.type] ?? i.type}</T>
              <T v="small">{[fmtDate(d), fmtTime(d), customer ? '' : i.byName, customer ? '' : i.note].filter(Boolean).join(' · ')}</T>
            </View>
          </Row>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border,
  },
  content: { padding: 16, gap: 14, flexGrow: 1 },
  footer: { padding: 16, paddingTop: 12, backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.border, gap: 8 },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 14 },
  btn: { height: 54, borderRadius: 14, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  iconBtn: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 24, paddingHorizontal: 10, borderRadius: 999 },
  input: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderWidth: 1, borderColor: C.borderStrong,
    borderRadius: 12, backgroundColor: C.surface, paddingHorizontal: 14,
  },
  choice: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 6, flexDirection: 'row' },
});
