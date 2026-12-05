import type { ReactNode } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SurfaceCard } from "@/src/components/premium/screen";
import { spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

export function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { palette, styles } = useThemedStyles(createStyles);

  return (
    <View style={styles.section}>
      <Text style={[styles.label, { color: palette.textMuted }]}>{title}</Text>
      <SurfaceCard style={styles.card}>{children}</SurfaceCard>
    </View>
  );
}

export function ProfileInfoRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);

  return (
    <View
      style={[
        styles.infoRow,
        { borderBottomColor: palette.borderSubtle },
        last && styles.lastRow,
      ]}
    >
      <Text style={[styles.infoLabel, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: palette.textPrimary }]}>{value}</Text>
    </View>
  );
}

export function ProfileLinkRow({
  label,
  onPress,
  destructive = false,
  last = false,
}: {
  label: string;
  onPress: () => void;
  destructive?: boolean;
  last?: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.linkRow,
        { borderBottomColor: palette.borderSubtle },
        last && styles.lastRow,
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.linkLabel,
          { color: palette.textPrimary },
          destructive && { color: palette.error },
        ]}
      >
        {label}
      </Text>
      {!destructive ? (
        <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
      ) : null}
    </Pressable>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  label: {
    ...typography.overline,
    color: palette.textMuted,
  },
  card: {
    padding: 0,
    overflow: "hidden",
  },
  infoRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
    gap: 2,
  },
  infoLabel: {
    ...typography.caption,
    color: palette.textMuted,
  },
  infoValue: {
    ...typography.callout,
    color: palette.textPrimary,
  },
  linkRow: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
  },
  linkLabel: {
    ...typography.callout,
    color: palette.textPrimary,
    fontWeight: "600",
  },
  destructive: {
    color: palette.error,
  },
  pressed: {
    opacity: 0.85,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
});
