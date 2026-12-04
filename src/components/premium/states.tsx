import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { radius, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


export function ScreenSkeleton({ rows = 4 }: { rows?: number }) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View accessibilityLabel="Loading content" style={styles.skeletonWrap}>
      {Array.from({ length: rows }, (_, index) => (
        <View
          key={index}
          style={[
            styles.skeleton,
            index === 0 ? styles.skeletonLead : styles.skeletonRow,
          ]}
        />
      ))}
    </View>
  );
}

export function InlineNotice({
  message,
  tone = "error",
}: {
  message: string;
  tone?: "error" | "warning" | "info";
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const config = {
    error: {
      icon: "alert-circle" as const,
      foreground: palette.error,
      background: palette.errorSoft,
    },
    warning: {
      icon: "warning" as const,
      foreground: palette.warning,
      background: palette.warningSoft,
    },
    info: {
      icon: "information-circle" as const,
      foreground: palette.info,
      background: palette.infoSoft,
    },
  }[tone];

  return (
    <View
      accessible
      accessibilityRole="alert"
      style={[styles.notice, { backgroundColor: config.background }]}
    >
      <Ionicons name={config.icon} size={18} color={config.foreground} />
      <Text style={styles.noticeText}>{message}</Text>
    </View>
  );
}

export function ScreenErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.errorCard}>
      <View style={styles.errorIcon}>
        <Ionicons name="cloud-offline-outline" size={24} color={palette.error} />
      </View>
      <Text style={styles.errorTitle}>Couldn’t load this page</Text>
      <Text style={styles.errorBody}>{message}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
      >
        <Text style={styles.retryText}>Try again</Text>
      </Pressable>
    </View>
  );
}

export function EmptyPanel({
  icon = "sparkles-outline",
  title,
  body,
}: {
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  body?: string;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={22} color={palette.goldText} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  skeletonWrap: {
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
  skeleton: {
    backgroundColor: palette.bgSubtle,
    borderRadius: radius.lg,
  },
  skeletonLead: {
    height: 88,
  },
  skeletonRow: {
    height: 72,
  },
  notice: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  noticeText: {
    ...typography.footnote,
    color: palette.textPrimary,
    flex: 1,
  },
  errorCard: {
    alignItems: "center",
    backgroundColor: palette.bgSurface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  errorIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.errorSoft,
    marginBottom: spacing.md,
  },
  errorTitle: {
    ...typography.title3,
    color: palette.textPrimary,
  },
  errorBody: {
    ...typography.footnote,
    color: palette.textMuted,
    textAlign: "center",
    marginTop: spacing.xs,
  },
  retry: {
    minHeight: 44,
    minWidth: 120,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.gold,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  retryText: {
    ...typography.bodyStrong,
    color: palette.goldForeground,
  },
  pressed: {
    opacity: 0.8,
  },
  empty: {
    alignItems: "center",
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    backgroundColor: palette.bgSurface,
    borderRadius: radius.lg,
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: palette.goldSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    ...typography.title3,
    color: palette.textPrimary,
    textAlign: "center",
  },
  emptyBody: {
    ...typography.footnote,
    color: palette.textMuted,
    textAlign: "center",
    marginTop: spacing.xs,
  },
});
