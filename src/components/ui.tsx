import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { EmptyPanel } from "@/src/components/premium/states";
import { useKeyboardAwareInputFocus } from "./keyboard-aware-scroll-view";

import {
  layout,
  radius,
  spacing,
  typography,
  type ThemeColors,
} from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


function lightHaptic() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
    () => undefined,
  );
}

export function ScreenTitle({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screenTitle, { paddingTop: insets.top + 6 }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.screenTitleText}>{title}</Text>
        {subtitle ? (
          <Text style={styles.screenTitleSub}>{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function Screen({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  padded?: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View
      style={[
        styles.screen,
        padded && { paddingHorizontal: layout.screenPad },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export { KeyboardAwareScrollView } from "./keyboard-aware-scroll-view";

export function Overline({
  children,
  light = false,
}: {
  children: string;
  light?: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <Text style={[styles.overline, light && { color: palette.textOnNavyMuted }]}>
      {children}
    </Text>
  );
}

export function Field({
  label,
  style,
  onFocus,
  onBlur,
  tone = "default",
  ...props
}: TextInputProps & { label: string; tone?: "default" | "onNavy" }) {
  const { palette, styles } = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const notifyKeyboardAwareFocus = useKeyboardAwareInputFocus();
  const onNavy = tone === "onNavy";
  return (
    <View style={styles.field}>
      {label ? (
        <Text style={[styles.fieldLabel, onNavy && styles.fieldLabelOnNavy]}>
          {label}
        </Text>
      ) : null}
      <TextInput
        ref={inputRef}
        placeholderTextColor={
          onNavy ? palette.textOnNavyMuted : palette.textMuted
        }
        style={[
          styles.fieldInput,
          onNavy && styles.fieldInputOnNavy,
          focused &&
            (onNavy
              ? styles.fieldInputOnNavyFocused
              : styles.fieldInputFocused),
          style,
        ]}
        onFocus={(event) => {
          setFocused(true);
          notifyKeyboardAwareFocus(inputRef.current);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? label}
      />
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  tone = "gold",
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  tone?: "gold" | "navy" | "danger";
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const bg =
    tone === "navy"
      ? palette.navyMuted
      : tone === "danger"
        ? palette.error
        : palette.gold;
  const fg = tone === "gold" ? palette.goldForeground : palette.textOnNavy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{
        disabled: Boolean(disabled || loading),
        busy: loading,
      }}
      onPress={() => {
        lightHaptic();
        onPress();
      }}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.primaryBtn,
        { backgroundColor: bg },
        (disabled || loading) && { opacity: 0.45 },
        pressed &&
          !disabled && { opacity: 0.88, transform: [{ scale: 0.985 }] },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={[styles.primaryBtnText, { color: fg }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function GhostButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      onPress={() => {
        lightHaptic();
        onPress();
      }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.ghostBtn,
        pressed && { backgroundColor: palette.bgSubtle },
      ]}
    >
      <Text style={styles.ghostBtnText}>{label}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(active) }}
      onPress={() => {
        lightHaptic();
        onPress();
      }}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ChipRow({
  children,
  wrap = false,
}: {
  children: React.ReactNode;
  /** Wrap chips onto multiple rows — use for small, bounded sets so every option is visible. */
  wrap?: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  if (wrap) {
    return <View style={styles.chipRowWrap}>{children}</View>;
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipScroll}
      contentContainerStyle={styles.chipRow}
    >
      {children}
    </ScrollView>
  );
}

export function ListRow({
  title,
  subtitle,
  meta,
  onPress,
  trailing,
  first,
  last,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  onPress?: () => void;
  trailing?: React.ReactNode;
  first?: boolean;
  last?: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.listRow,
        first && styles.listRowFirst,
        last && styles.listRowLast,
        !last && styles.listRowDivider,
        pressed && onPress && { backgroundColor: palette.bgSubtle },
      ]}
    >
      <View style={styles.listRowBody}>
        <Text style={styles.listRowTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.listRowSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
        {meta ? (
          <Text style={styles.listRowMeta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      {trailing}
    </Pressable>
  );
}

export function Group({ children }: { children: React.ReactNode }) {
  const { palette, styles } = useThemedStyles(createStyles);
  return <View style={styles.group}>{children}</View>;
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  const { palette, styles } = useThemedStyles(createStyles);
  return <EmptyPanel title={title} body={body} />;
}

export function Avatar({
  name,
  imageUri,
  size = 48,
}: {
  name?: string | null;
  imageUri?: string | null;
  size?: number;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const initials =
    name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "?";
  return (
    <View
      accessibilityLabel={`${name || "User"} profile picture`}
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={{ width: size, height: size }}
          resizeMode="cover"
        />
      ) : (
        <Text style={[styles.avatarText, { fontSize: size * 0.34 }]}>
          {initials}
        </Text>
      )}
    </View>
  );
}

export function StatusDot({ color }: { color: string }) {
  const { palette, styles } = useThemedStyles(createStyles);
  return <View style={[styles.statusDot, { backgroundColor: color }]} />;
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.bgBase,
  },
  screenTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  screenTitleText: {
    ...typography.title1,
    color: palette.textPrimary,
  },
  screenTitleSub: {
    ...typography.footnote,
    color: palette.textMuted,
    marginTop: 2,
  },
  overline: {
    ...typography.overline,
    color: palette.textMuted,
  },
  field: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    ...typography.caption,
    color: palette.textMuted,
    marginBottom: spacing.sm,
  },
  fieldInput: {
    ...typography.body,
    color: palette.textPrimary,
    backgroundColor: palette.bgSubtle,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "transparent",
  },
  fieldInputFocused: {
    backgroundColor: palette.bgSurface,
    borderColor: palette.gold,
  },
  fieldLabelOnNavy: {
    color: palette.textOnNavyMuted,
  },
  fieldInputOnNavy: {
    color: palette.textOnNavy,
    backgroundColor: palette.navyMuted,
    borderColor: palette.goldBorder,
  },
  fieldInputOnNavyFocused: {
    backgroundColor: palette.navyMuted,
    borderColor: palette.gold,
  },
  primaryBtn: {
    borderRadius: radius.md,
    paddingVertical: 16,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 54,
    flexShrink: 0,
  },
  primaryBtnText: {
    ...typography.bodyStrong,
  },
  ghostBtn: {
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  ghostBtnText: {
    ...typography.bodyStrong,
    color: palette.textPrimary,
  },
  chipScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  chipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: 4,
    paddingBottom: spacing.sm,
  },
  chipRowWrap: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
    paddingVertical: 4,
    paddingBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: palette.bgSurface,
    borderWidth: 1,
    borderColor: palette.border,
    flexGrow: 0,
    alignSelf: "center",
  },
  chipActive: {
    backgroundColor: palette.gold,
    borderColor: palette.gold,
  },
  chipText: {
    ...typography.footnote,
    fontWeight: "600",
    color: palette.textPrimary,
  },
  chipTextActive: {
    color: palette.goldForeground,
  },
  group: {
    backgroundColor: palette.bgSurface,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    backgroundColor: palette.bgSurface,
  },
  listRowFirst: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  listRowLast: {
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  listRowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
  },
  listRowBody: {
    flex: 1,
    minWidth: 0,
  },
  listRowTitle: {
    ...typography.bodyStrong,
    color: palette.textPrimary,
  },
  listRowSubtitle: {
    ...typography.footnote,
    color: palette.textMuted,
    marginTop: 2,
  },
  listRowMeta: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: 4,
  },
  empty: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyTitle: {
    ...typography.title3,
    color: palette.textPrimary,
    textAlign: "center",
  },
  emptyBody: {
    ...typography.callout,
    color: palette.textMuted,
    textAlign: "center",
    marginTop: spacing.sm,
  },
  avatar: {
    backgroundColor: palette.navyMuted,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarText: {
    color: palette.gold,
    fontWeight: "700",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
