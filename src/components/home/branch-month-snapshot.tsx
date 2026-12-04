import { StyleSheet, Text, View } from "react-native";
import type { PastorHomeMonthSnapshot } from "@repo/types";
import { SurfaceCard } from "@/src/components/premium/screen";
import { formatMoney } from "@/src/lib/format";
import { colors, spacing, typography } from "@/src/theme/tokens";
import { useTheme } from "@/src/theme/theme-context";

export function BranchMonthSnapshot({
  month,
  unitLabel = "Sundays",
}: {
  month: PastorHomeMonthSnapshot;
  unitLabel?: string;
}) {
  const currency = month.totals.currency;
  const { palette } = useTheme();

  return (
    <View style={styles.root}>
      <Text style={[styles.section, { color: palette.textMuted }]}>{month.label} snapshot</Text>
      <SurfaceCard style={styles.card}>
        <Text style={[styles.headline, { color: palette.textPrimary }]}>
          {month.weeksReported} of {month.weeksExpected} {unitLabel} reported
        </Text>
        <Text style={[styles.meta, { color: palette.textMuted }]}>
          Tithe {formatMoney(month.totals.tithe, currency)} · Offering{" "}
          {formatMoney(month.totals.offering, currency)}
        </Text>
      </SurfaceCard>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.sm,
  },
  section: {
    ...typography.overline,
    color: colors.textMuted,
  },
  card: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  headline: {
    ...typography.callout,
    color: colors.textPrimary,
    fontWeight: "600",
  },
  meta: {
    ...typography.footnote,
    color: colors.textMuted,
  },
});
