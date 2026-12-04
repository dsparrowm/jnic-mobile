import { useState } from "react";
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
import { useTheme } from "@/src/theme/theme-context";

import {
  colors,
  layout,
  radius,
  spacing,
  typography,
} from "@/src/theme/tokens";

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
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  return (
    <View style={[styles.screenTitle, { paddingTop: insets.top + 6 }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.screenTitleText, { color: palette.textPrimary }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.screenTitleSub, { color: palette.textMuted }]}>
            {subtitle}
          </Text>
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
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: palette.bgBase },
        padded && { paddingHorizontal: layout.screenPad },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Overline({
  children,
  light = false,
}: {
  children: string;
  light?: boolean;
}) {
  const { palette } = useTheme();
  return (
    <Text
      style={[
        styles.overline,
        { color: light ? palette.textOnNavyMuted : palette.textMuted },
      ]}
    >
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
  const [focused, setFocused] = useState(false);
  const { palette } = useTheme();
  const onNavy = tone === "onNavy";
  return (
    <View style={styles.field}>
      {label ? (
        <Text
          style={[
            styles.fieldLabel,
            { color: onNavy ? palette.textOnNavyMuted : palette.textMuted },
          ]}
        >
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={
          onNavy ? palette.textOnNavyMuted : palette.textMuted
        }
        style={[
          styles.fieldInput,
          {
            color: onNavy ? palette.textOnNavy : palette.textPrimary,
            backgroundColor: onNavy ? palette.navyMuted : palette.bgSubtle,
          },
          onNavy && { borderColor: palette.goldBorder },
          focused && {
            backgroundColor: onNavy ? palette.navyMuted : palette.bgSurface,
            borderColor: palette.gold,
          },
          style,
        ]}
        onFocus={(event) => {
          setFocused(true);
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
  const { palette } = useTheme();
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
  const { palette } = useTheme();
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
      <Text style={[styles.ghostBtnText, { color: palette.textPrimary }]}>
        {label}
      </Text>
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
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(active) }}
      onPress={() => {
        lightHaptic();
        onPress();
      }}
      style={[
        styles.chip,
        {
          backgroundColor: active ? palette.gold : palette.bgSurface,
          borderColor: active ? palette.gold : palette.border,
        },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { color: active ? palette.goldForeground : palette.textPrimary },
        ]}
      >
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
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.listRow,
        { backgroundColor: palette.bgSurface },
        first && styles.listRowFirst,
        last && styles.listRowLast,
        !last && [styles.listRowDivider, { borderBottomColor: palette.borderSubtle }],
        pressed && onPress && { backgroundColor: palette.bgSubtle },
      ]}
    >
      <View style={styles.listRowBody}>
        <Text
          style={[styles.listRowTitle, { color: palette.textPrimary }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[styles.listRowSubtitle, { color: palette.textMuted }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}
        {meta ? (
          <Text
            style={[styles.listRowMeta, { color: palette.textMuted }]}
            numberOfLines={1}
          >
            {meta}
          </Text>
        ) : null}
      </View>
      {trailing}
    </Pressable>
  );
}

export function Group({ children }: { children: React.ReactNode }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.group, { backgroundColor: palette.bgSurface }]}>
      {children}
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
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
  const initials =
    name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "?";
  const { palette } = useTheme();
  return (
    <View
      accessibilityLabel={`${name || "User"} profile picture`}
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.navyMuted,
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
        <Text
          style={[styles.avatarText, { fontSize: size * 0.34, color: palette.gold }]}
        >
          {initials}
        </Text>
      )}
    </View>
  );
}

export function StatusDot({ color }: { color: string }) {
  return <View style={[styles.statusDot, { backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bgBase,
  },
  screenTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  screenTitleText: {
    ...typography.title1,
    color: colors.textPrimary,
  },
  screenTitleSub: {
    ...typography.footnote,
    color: colors.textMuted,
    marginTop: 2,
  },
  overline: {
    ...typography.overline,
    color: colors.textMuted,
  },
  field: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  fieldInput: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.bgSubtle,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "transparent",
  },
  fieldInputFocused: {
    backgroundColor: colors.bgSurface,
    borderColor: colors.gold,
  },
  fieldLabelOnNavy: {
    color: colors.textOnNavyMuted,
  },
  fieldInputOnNavy: {
    color: colors.textOnNavy,
    backgroundColor: colors.navyMuted,
    borderColor: colors.goldBorder,
  },
  fieldInputOnNavyFocused: {
    backgroundColor: colors.navyMuted,
    borderColor: colors.gold,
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
    color: colors.textPrimary,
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
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.border,
    flexGrow: 0,
    alignSelf: "center",
  },
  chipActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  chipText: {
    ...typography.footnote,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  chipTextActive: {
    color: colors.goldForeground,
  },
  group: {
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    backgroundColor: colors.bgSurface,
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
    borderBottomColor: colors.borderSubtle,
  },
  listRowBody: {
    flex: 1,
    minWidth: 0,
  },
  listRowTitle: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  listRowSubtitle: {
    ...typography.footnote,
    color: colors.textMuted,
    marginTop: 2,
  },
  listRowMeta: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 4,
  },
  empty: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyTitle: {
    ...typography.title3,
    color: colors.textPrimary,
    textAlign: "center",
  },
  emptyBody: {
    ...typography.callout,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.sm,
  },
  avatar: {
    backgroundColor: colors.navyMuted,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarText: {
    color: colors.gold,
    fontWeight: "700",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
