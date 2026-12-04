import { StyleSheet, Text, View } from "react-native";
import type { PastorHomeMonthSnapshot } from "@repo/types";
import { SurfaceCard } from "@/src/components/premium/screen";
import { formatMoney } from "@/src/lib/format";
import { useTheme } from "@/src/theme/theme-context";
import { spacing, typography } from "@/src/theme/tokens";

export function BranchMonthSnapshot({
  month,
  unitLabel = "Sundays",
}: {
  month: PastorHomeMonthSnapshot;
  unitLabel?: string;
}) {
  const { palette } = useTheme();
  const currency = month.totals.currency;

  return (
    <View style={styles.root}>
      <Text style={[styles.section, { color: palette.textMuted }]}>
        {month.label} snapshot
      </Text>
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
  },
  card: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  headline: {
    ...typography.callout,
    fontWeight: "600",
  },
  meta: {
    ...typography.footnote,
  },
});
