import { Pressable, StyleSheet, Text, View } from "react-native";
import { Role, type HqDashboardResponse } from "@repo/types";
import { ProgressRing } from "@/src/components/progress-ring";
import { formatShortWeekLabel } from "@/src/lib/format";
import {
  radius,
  shadow,
  spacing,
  typography,
  type ThemeColors,
} from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


export function WeeklyHealthCard({
  dashboard,
  onPress,
}: {
  dashboard: HqDashboardResponse;
  onPress: () => void;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const { submitted, total } = dashboard.weeklyReporting;
  const percent = total > 0 ? Math.round((submitted / total) * 100) : 0;
  const week = formatShortWeekLabel(dashboard.weekLabel);
  const action =
    dashboard.role === Role.ADMIN ? "Open reports" : "Open approvals";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Weekly health. ${submitted} of ${total} branch reports received, ${percent} percent coverage. ${action}.`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        shadow.soft,
        pressed && styles.cardPressed,
      ]}
    >
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Weekly report coverage"
        accessibilityValue={{ min: 0, max: 100, now: percent, text: `${percent}%` }}
      >
        <ProgressRing
          percent={percent}
          size={74}
          strokeWidth={5}
          color={palette.gold}
          trackColor={palette.bgSubtle}
        >
          <Text style={styles.percent}>{percent}%</Text>
          <Text style={styles.percentLabel}>coverage</Text>
        </ProgressRing>
      </View>

      <View style={styles.copy}>
        <Text style={styles.title}>Weekly health</Text>
        <Text style={styles.description}>
          {submitted} of {total} branch reports received for {week}.
        </Text>
        <Text style={styles.link}>{action} →</Text>
      </View>
    </Pressable>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: palette.bgSurface,
    borderRadius: radius.xl,
    padding: spacing.md,
  },
  cardPressed: {
    opacity: 0.8,
  },
  percent: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: "700",
    color: palette.textPrimary,
  },
  percentLabel: {
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: palette.textMuted,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  title: {
    ...typography.title3,
    color: palette.textPrimary,
  },
  description: {
    ...typography.footnote,
    color: palette.textMuted,
  },
  link: {
    ...typography.footnote,
    fontWeight: "700",
    color: palette.goldText,
    marginTop: 2,
  },
});
