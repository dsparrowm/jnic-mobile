import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { RollupStatus, formatWeekEndingLabel, type StateSummaryResponse } from "@repo/types";
import { StatusPill } from "@/src/components/premium/controls";
import { SurfaceCard } from "@/src/components/premium/screen";
import { rollupLabel, rollupTone } from "@/src/components/weekly/status";
import { spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


function stateNudgeCopy(state: StateSummaryResponse) {
  const weekLabel = formatWeekEndingLabel(state.weekOf);
  const waitingZones = state.zones.filter((zone) => !zone.forwarded).length;

  if (state.rollup?.status === RollupStatus.STALE) {
    return {
      pill: rollupLabel(RollupStatus.STALE),
      tone: rollupTone(RollupStatus.STALE),
      title: "Needs re-forward",
      meta: "A zone changed after you sent this week to HQ",
    };
  }

  if (waitingZones > 0) {
    return {
      pill: "Follow up",
      tone: "warning" as const,
      title:
        waitingZones === 1
          ? "1 zone hasn't forwarded"
          : `${waitingZones} zones haven't forwarded`,
      meta: `Week ending ${weekLabel}`,
    };
  }

  if (state.rollup?.status === RollupStatus.FORWARDED) {
    return {
      pill: rollupLabel(RollupStatus.FORWARDED),
      tone: rollupTone(RollupStatus.FORWARDED),
      title: "Sent to HQ",
      meta: `Week ending ${weekLabel}`,
    };
  }

  return {
    pill: rollupLabel(RollupStatus.IN_REVIEW),
    tone: rollupTone(RollupStatus.IN_REVIEW),
    title: "Ready to forward",
    meta: "Every zone has forwarded this week",
  };
}

export function StateActionNudge({
  state,
  onPress,
}: {
  state: StateSummaryResponse;
  onPress: () => void;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const copy = stateNudgeCopy(state);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [pressed && { opacity: 0.92 }]}
    >
      <SurfaceCard style={styles.card}>
        <View style={styles.row}>
          <View style={styles.copy}>
            <View style={styles.top}>
              <StatusPill label={copy.pill} tone={copy.tone} />
              <Text style={styles.title}>{copy.title}</Text>
            </View>
            <Text style={styles.meta}>{copy.meta}</Text>
          </View>
          <View style={styles.trailing}>
            <Text style={styles.action}>Reports</Text>
            <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
          </View>
        </View>
      </SurfaceCard>
    </Pressable>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  card: {
    padding: spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  title: {
    ...typography.callout,
    color: palette.textPrimary,
    fontWeight: "600",
  },
  meta: {
    ...typography.footnote,
    color: palette.textMuted,
  },
  trailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  action: {
    ...typography.caption,
    color: palette.textMuted,
    fontWeight: "600",
  },
});
