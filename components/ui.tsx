import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { radius, shadow, space, useTheme } from '../lib/theme';
import { initials, toneColor } from '../lib/utils';

export type Tone = 'success' | 'warn' | 'danger' | 'info' | 'neutral';

export function Screen({
  children,
  edges = ['top'],
  style,
}: {
  children: React.ReactNode;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  style?: ViewStyle;
}) {
  const c = useTheme();
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: c.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

export function AppHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: space.lg,
        paddingBottom: space.md,
        paddingTop: space.sm,
        gap: space.md,
      }}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          hitSlop={10}
          style={{
            width: 38,
            height: 38,
            borderRadius: radius.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: c.card,
            borderWidth: 1,
            borderColor: c.border,
          }}>
          <Ionicons name="chevron-back" size={20} color={c.text} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text
          style={{ color: c.text, fontSize: 21, fontWeight: '800', letterSpacing: -0.4 }}
          numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ color: c.sub, fontSize: 12.5, marginTop: 2 }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
  padded = true,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  padded?: boolean;
}) {
  const c = useTheme();
  const body = (
    <View
      style={[
        {
          backgroundColor: c.card,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: c.border,
          padding: padded ? space.lg : 0,
        },
        shadow(c, 1),
        style,
      ]}>
      {children}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      {body}
    </Pressable>
  );
}

export function Btn({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  small,
  style,
  tone,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  style?: ViewStyle;
  tone?: string;
}) {
  const c = useTheme();
  const map: Record<string, { bg: string; fg: string; border: string }> = {
    primary: { bg: tone || c.primary, fg: c.dark ? '#04101F' : '#FFFFFF', border: 'transparent' },
    success: { bg: c.success, fg: c.dark ? '#04101F' : '#FFFFFF', border: 'transparent' },
    danger: { bg: c.danger, fg: c.dark ? '#1A0507' : '#FFFFFF', border: 'transparent' },
    secondary: { bg: c.card, fg: c.text, border: c.border },
    ghost: { bg: 'transparent', fg: c.primary, border: 'transparent' },
  };
  const s = map[variant];
  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        {
          backgroundColor: s.bg,
          borderColor: s.border,
          borderWidth: s.border === 'transparent' ? 0 : 1,
          borderRadius: radius.md,
          paddingVertical: small ? 9 : 14,
          paddingHorizontal: small ? 12 : 18,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={s.fg} />
      ) : icon ? (
        <Ionicons name={icon} size={small ? 15 : 18} color={s.fg} />
      ) : null}
      <Text style={{ color: s.fg, fontWeight: '700', fontSize: small ? 13 : 15 }}>{title}</Text>
    </Pressable>
  );
}

export function IconBtn({
  icon,
  onPress,
  badge,
  tone,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  badge?: number;
  tone?: string;
}) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => ({
        width: 38,
        height: 38,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.border,
        opacity: pressed ? 0.7 : 1,
      })}>
      <Ionicons name={icon} size={19} color={tone || c.text} />
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: -4,
            right: -4,
            minWidth: 18,
            height: 18,
            paddingHorizontal: 4,
            borderRadius: 9,
            backgroundColor: c.danger,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>
            {badge > 99 ? '99+' : badge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Chip({
  label,
  tone = 'neutral',
  icon,
  style,
}: {
  label: string;
  tone?: Tone;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}) {
  const c = useTheme();
  const t = toneColor(c, tone);
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          backgroundColor: t.bg,
          paddingHorizontal: 9,
          paddingVertical: 4,
          borderRadius: radius.pill,
          alignSelf: 'flex-start',
        },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={12} color={t.fg} /> : null}
      <Text style={{ color: t.fg, fontSize: 11.5, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function StatTile({
  label,
  value,
  icon,
  tone = 'info',
  onPress,
  sub,
}: {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  tone?: Tone;
  onPress?: () => void;
  sub?: string;
}) {
  const c = useTheme();
  const t = toneColor(c, tone);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        {
          flex: 1,
          minWidth: 148,
          backgroundColor: c.card,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: c.border,
          padding: space.lg,
          opacity: pressed && onPress ? 0.75 : 1,
        },
        shadow(c, 1),
      ]}>
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: radius.sm,
          backgroundColor: t.bg,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 10,
        }}>
        <Ionicons name={icon} size={17} color={t.fg} />
      </View>
      <Text style={{ color: c.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.6 }}>
        {value}
      </Text>
      <Text style={{ color: c.sub, fontSize: 12, marginTop: 2 }}>{label}</Text>
      {sub ? (
        <Text style={{ color: t.fg, fontSize: 11, marginTop: 4, fontWeight: '700' }}>{sub}</Text>
      ) : null}
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secure,
  multiline,
  icon,
  required,
  hint,
  error,
  editable = true,
  autoCapitalize,
  returnKeyType,
  onSubmitEditing,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad' | 'decimal-pad';
  secure?: boolean;
  multiline?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  required?: boolean;
  hint?: string;
  error?: string;
  editable?: boolean;
  autoCapitalize?: 'none' | 'words' | 'sentences' | 'characters';
  returnKeyType?: 'done' | 'next' | 'go' | 'send';
  onSubmitEditing?: () => void;
}) {
  const c = useTheme();
  const [hidden, setHidden] = useState(!!secure);
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: space.md }}>
      <Text style={{ color: c.sub, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
        {label}
        {required ? <Text style={{ color: c.danger }}> *</Text> : null}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          backgroundColor: editable ? c.cardAlt : c.bgAlt,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: error ? c.danger : focus ? c.primary : c.border,
          paddingHorizontal: 12,
          gap: 8,
        }}>
        {icon ? (
          <Ionicons name={icon} size={17} color={c.faint} style={{ marginTop: multiline ? 13 : 0 }} />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.faint}
          keyboardType={keyboardType}
          secureTextEntry={hidden}
          multiline={multiline}
          editable={editable}
          autoCapitalize={autoCapitalize}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={
            {
              flex: 1,
              color: c.text,
              fontSize: 15,
              paddingVertical: multiline ? 12 : 13,
              minHeight: multiline ? 84 : undefined,
              textAlignVertical: multiline ? 'top' : 'center',
              outlineStyle: 'none',
            } as unknown as TextStyle
          }
        />
        {secure ? (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={18} color={c.faint} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={{ color: c.danger, fontSize: 11.5, marginTop: 5 }}>{error}</Text>
      ) : hint ? (
        <Text style={{ color: c.faint, fontSize: 11.5, marginTop: 5 }}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function Sheet({
  visible,
  onClose,
  title,
  children,
  full,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  const c = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View
            style={{
              backgroundColor: c.bg,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              maxHeight: full ? '92%' : '84%',
              borderTopWidth: 1,
              borderColor: c.border,
            }}>
            <View style={{ alignItems: 'center', paddingTop: 10 }}>
              <View style={{ width: 42, height: 4, borderRadius: 2, backgroundColor: c.border }} />
            </View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: space.lg,
                paddingVertical: space.md,
              }}>
              <Text style={{ flex: 1, color: c.text, fontSize: 18, fontWeight: '800' }}>{title}</Text>
              <Pressable onPress={onClose} hitSlop={10}>
                <Ionicons name="close" size={22} color={c.sub} />
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 34 }}>
              {children}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export function PickerField<T extends string>({
  label,
  value,
  options,
  onChange,
  required,
  icon,
  renderLabel,
}: {
  label: string;
  value: T;
  options: T[];
  onChange: (v: T) => void;
  required?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  renderLabel?: (v: T) => string;
}) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  const lbl = (v: T) => (renderLabel ? renderLabel(v) : v);
  return (
    <View style={{ marginBottom: space.md }}>
      <Text style={{ color: c.sub, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
        {label}
        {required ? <Text style={{ color: c.danger }}> *</Text> : null}
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: c.cardAlt,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: c.border,
          paddingHorizontal: 12,
          paddingVertical: 14,
          gap: 8,
        }}>
        {icon ? <Ionicons name={icon} size={17} color={c.faint} /> : null}
        <Text style={{ flex: 1, color: value ? c.text : c.faint, fontSize: 15 }} numberOfLines={1}>
          {value ? lbl(value) : 'Select\u2026'}
        </Text>
        <Ionicons name="chevron-down" size={17} color={c.faint} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {options.map((o) => (
          <Pressable
            key={o}
            onPress={() => {
              onChange(o);
              setOpen(false);
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 15,
              borderBottomWidth: 1,
              borderBottomColor: c.border,
            }}>
            <Text style={{ color: c.text, fontSize: 15, flex: 1, paddingRight: 12 }}>{lbl(o)}</Text>
            {o === value ? <Ionicons name="checkmark-circle" size={20} color={c.primary} /> : null}
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}

export function SectionTitle({
  children,
  right,
}: {
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  const c = useTheme();
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.md, marginTop: space.sm }}>
      <Text style={{ flex: 1, color: c.text, fontSize: 15.5, fontWeight: '800', letterSpacing: -0.2 }}>
        {children}
      </Text>
      {right}
    </View>
  );
}

export function Row({
  label,
  value,
  icon,
  tone,
  multiline,
}: {
  label: string;
  value?: string | null;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: string;
  multiline?: boolean;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: multiline ? 'flex-start' : 'center',
        paddingVertical: 7,
        gap: 10,
      }}>
      {icon ? (
        <Ionicons name={icon} size={15} color={c.faint} style={{ marginTop: multiline ? 2 : 0 }} />
      ) : null}
      <Text style={{ color: c.sub, fontSize: 13, width: 120 }}>{label}</Text>
      <Text
        style={{
          flex: 1,
          color: tone || c.text,
          fontSize: 13.5,
          fontWeight: '600',
          textAlign: multiline ? 'left' : 'right',
        }}>
        {value ?? '\u2014'}
      </Text>
    </View>
  );
}

export function SwitchRow({
  label,
  desc,
  value,
  onValueChange,
  icon,
}: {
  label: string;
  desc?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 12 }}>
      {icon ? (
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: radius.sm,
            backgroundColor: c.bgAlt,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Ionicons name={icon} size={16} color={c.sub} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontSize: 14.5, fontWeight: '600' }}>{label}</Text>
        {desc ? (
          <Text style={{ color: c.sub, fontSize: 12, marginTop: 2, lineHeight: 16 }}>{desc}</Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: c.primary, false: c.border }}
        thumbColor={Platform.OS === 'android' ? (value ? '#fff' : c.faint) : undefined}
      />
    </View>
  );
}

export function Divider() {
  const c = useTheme();
  return <View style={{ height: 1, backgroundColor: c.border, marginVertical: space.sm }} />;
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  const c = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 46, paddingHorizontal: space.xl }}>
      <View
        style={{
          width: 62,
          height: 62,
          borderRadius: 31,
          backgroundColor: c.bgAlt,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: space.lg,
        }}>
        <Ionicons name={icon} size={27} color={c.faint} />
      </View>
      <Text style={{ color: c.text, fontSize: 16, fontWeight: '700', textAlign: 'center' }}>
        {title}
      </Text>
      {text ? (
        <Text style={{ color: c.sub, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>
          {text}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: space.lg }}>{action}</View> : null}
    </View>
  );
}

export function Avatar({ uri, name, size = 44 }: { uri?: string; name: string; size?: number }) {
  const c = useTheme();
  const [err, setErr] = useState(false);
  if (!uri || err) {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: c.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Text style={{ color: c.primary, fontWeight: '800', fontSize: size * 0.36 }}>
          {initials(name)}
        </Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri }}
      onError={() => setErr(true)}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.bgAlt }}
      contentFit="cover"
      transition={200}
    />
  );
}

export function Banner({
  tone = 'info',
  title,
  text,
  icon,
  action,
}: {
  tone?: Tone;
  title: string;
  text?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  action?: React.ReactNode;
}) {
  const c = useTheme();
  const t = toneColor(c, tone);
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 10,
        backgroundColor: t.bg,
        borderRadius: radius.md,
        padding: space.md,
        borderWidth: 1,
        borderColor: t.fg + '33',
        alignItems: 'flex-start',
      }}>
      <Ionicons name={icon || 'information-circle'} size={18} color={t.fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.fg, fontWeight: '800', fontSize: 13 }}>{title}</Text>
        {text ? (
          <Text style={{ color: c.text, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>{text}</Text>
        ) : null}
        {action ? <View style={{ marginTop: 10 }}>{action}</View> : null}
      </View>
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  labels,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  labels?: Record<string, string>;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: c.bgAlt,
        borderRadius: radius.md,
        padding: 3,
        gap: 3,
      }}>
      {options.map((o) => {
        const active = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            style={{
              flex: 1,
              paddingVertical: 9,
              borderRadius: radius.sm,
              backgroundColor: active ? c.card : 'transparent',
              alignItems: 'center',
            }}>
            <Text
              style={{ color: active ? c.text : c.sub, fontWeight: active ? '800' : '600', fontSize: 12.5 }}>
              {labels?.[o] || o}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({ pct, tone }: { pct: number; tone?: string }) {
  const c = useTheme();
  return (
    <View style={{ height: 7, backgroundColor: c.bgAlt, borderRadius: 4, overflow: 'hidden' }}>
      <View
        style={{
          width: `${Math.max(0, Math.min(100, pct))}%`,
          height: '100%',
          backgroundColor: tone || c.primary,
        }}
      />
    </View>
  );
}

export function KAV({ children }: { children: React.ReactNode }) {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
      {children}
    </KeyboardAvoidingView>
  );
}

export const ui = StyleSheet.create({
  gridRow: { flexDirection: 'row', gap: space.md, marginBottom: space.md },
});
