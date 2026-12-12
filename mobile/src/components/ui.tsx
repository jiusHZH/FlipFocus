import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';

import { colors, radius, shadows, spacing, type } from '../theme';

export function Card({ children, style }: React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

interface IconButtonProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

export function IconButton({ icon, label, onPress, disabled, destructive }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && styles.buttonPressed, disabled && styles.buttonDisabled]}
    >
      <Ionicons name={icon} size={18} color={destructive ? colors.warningInk : colors.primaryDark} />
    </Pressable>
  );
}

interface ScreenProps extends React.PropsWithChildren {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
  headerRight?: React.ReactNode;
  scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>>;
}

export function Screen({ title, eyebrow, subtitle, children, refreshing = false, onRefresh, headerRight, scrollRef }: ScreenProps) {
  const compact = useWindowDimensions().width < 365;
  return (
    <ScrollView
      ref={scrollRef}
      style={styles.screen}
      contentContainerStyle={styles.screenContent}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
    >
      <View style={[styles.headerRow, compact && { gap: 8, marginBottom: 14 }]}>
        <View style={styles.headerCopy}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text style={[styles.title, compact && { fontSize: 24 }]}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {headerRight}
      </View>
      {children}
    </ScrollView>
  );
}

export function SectionHeader({ title, caption, action }: { title: string; caption?: string; action?: React.ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.headerCopy}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {caption ? <Text style={styles.sectionCaption}>{caption}</Text> : null}
      </View>
      {action}
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[`button_${variant}`],
        pressed && styles.buttonPressed,
        isDisabled && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? '#FFFFFF' : colors.primary} /> : null}
      {!loading && icon}
      <Text style={[styles.buttonText, styles[`buttonText_${variant}`], textStyle]}>{label}</Text>
    </Pressable>
  );
}

export function FormInput({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        {...props}
        style={[styles.input, props.multiline && styles.multilineInput, error && styles.inputError, props.style]}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function ProgressBar({ progress, color = colors.primary, height = 8 }: { progress: number; color?: string; height?: number }) {
  const normalized = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  return (
    <View style={[styles.progressTrack, { height, borderRadius: height / 2 }]}>
      <View style={[styles.progressFill, { width: `${normalized * 100}%`, backgroundColor: color, borderRadius: height / 2 }]} />
    </View>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <View style={styles.errorBanner} accessibilityRole="alert">
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
    </View>
  );
}

export function LoadingView({ label = 'Growing your garden…' }: { label?: string }) {
  return (
    <View style={styles.loadingView}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

export async function confirmAction(title: string, message: string): Promise<boolean> {
  if (Platform.OS === 'web') return window.confirm(`${title}\n\n${message}`);
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgCanvas },
  iconButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgSurfaceMuted, borderRadius: radius.pill },
  screenContent: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: spacing.md, paddingBottom: spacing.lg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg, gap: spacing.md },
  headerCopy: { flex: 1 },
  eyebrow: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 },
  title: type.title,
  subtitle: { color: colors.textSecondary, fontSize: 14, lineHeight: 21, marginTop: 5 },
  card: { ...shadows.paper, backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm, marginBottom: spacing.sm },
  sectionTitle: type.heading,
  sectionCaption: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 3 },
  button: { minHeight: 46, paddingHorizontal: 18, paddingVertical: 12, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1 },
  button_primary: { backgroundColor: colors.primary, borderColor: colors.primary },
  button_secondary: { backgroundColor: colors.bgMintAccent, borderColor: colors.borderSubtle },
  button_ghost: { backgroundColor: 'transparent', borderColor: colors.borderSubtle },
  button_danger: { backgroundColor: colors.danger, borderColor: colors.danger },
  buttonPressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  buttonText_primary: { color: '#FFFFFF' },
  buttonText_secondary: { color: colors.primaryDark },
  buttonText_ghost: { color: colors.textSecondary },
  buttonText_danger: { color: '#FFFFFF' },
  fieldWrap: { marginBottom: spacing.md },
  fieldLabel: { ...type.label, marginBottom: 7 },
  input: { minHeight: 48, backgroundColor: colors.bgCanvas, color: colors.textPrimary, borderColor: colors.borderSubtle, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  multilineInput: { minHeight: 94, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger },
  fieldError: { color: colors.danger, fontSize: 12, lineHeight: 17, marginTop: 5 },
  progressTrack: { width: '100%', backgroundColor: colors.bgSurfaceMuted, overflow: 'hidden' },
  progressFill: { height: '100%' },
  errorBanner: { backgroundColor: '#FFF4F1', borderColor: '#EFC8C2', borderWidth: 1, borderRadius: radius.md, padding: 12, marginBottom: spacing.md },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  emptyState: { alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
  emptyTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: 5 },
  emptyMessage: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, textAlign: 'center' },
  loadingView: { minHeight: 240, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: colors.textSecondary, fontSize: 14 },
});
