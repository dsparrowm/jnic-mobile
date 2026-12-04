import type { ReactNode } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SurfaceCard } from "@/src/components/premium/screen";
import { useTheme } from "@/src/theme/theme-context";
import { spacing, typography } from "@/src/theme/tokens";

export function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { palette } = useTheme();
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
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.infoRow,
        { borderBottomColor: palette.borderSubtle },
        last && styles.lastRow,
      ]}
    >
      <Text style={[styles.infoLabel, { color: palette.textMuted }]}>
        {label}
      </Text>
      <Text style={[styles.infoValue, { color: palette.textPrimary }]}>
        {value}
      </Text>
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
  const { palette } = useTheme();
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
          { color: destructive ? palette.error : palette.textPrimary },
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

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  label: {
    ...typography.overline,
  },
  card: {
    padding: 0,
    overflow: "hidden",
  },
  infoRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  infoLabel: {
    ...typography.caption,
  },
  infoValue: {
    ...typography.callout,
  },
  linkRow: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  linkLabel: {
    ...typography.callout,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.85,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
});
