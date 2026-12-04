import { StyleSheet, Text, View } from "react-native";
import type { PastorHomeMonthSnapshot } from "@repo/types";
import { SurfaceCard } from "@/src/components/premium/screen";
import { formatMoney } from "@/src/lib/format";
import { spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

export function BranchMonthSnapshot({
  month,
  unitLabel = "Sundays",
}: {
  month: PastorHomeMonthSnapshot;
  unitLabel?: string;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const currency = month.totals.currency;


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

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: {
    gap: spacing.sm,
  },
  section: {
    ...typography.overline,
    color: palette.textMuted,
  },
  card: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  headline: {
    ...typography.callout,
    color: palette.textPrimary,
    fontWeight: "600",
  },
  meta: {
    ...typography.footnote,
    color: palette.textMuted,
  },
});
