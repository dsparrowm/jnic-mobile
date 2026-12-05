import { StyleSheet, Text, View } from "react-native";
import type { PastorHomeWeekReport } from "@repo/types";
import { SurfaceCard } from "@/src/components/premium/screen";
import { formatCount, formatMoney } from "@/src/lib/format";
import { radius, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

function MetricCell({
  label,
  value,
  money = false,
  currency = "NGN",
}: {
  label: string;
  value: number | null | undefined;
  money?: boolean;
  currency?: string;
}) {
  const { palette, styles } = useThemedStyles(createStyles);

  const display =
    value == null
      ? "—"
      : money
        ? formatMoney(value, currency)
        : formatCount(value);

  return (
    <View style={[styles.cell, { backgroundColor: palette.bgSubtle }]}>
      <Text style={[styles.label, { color: palette.textMuted }]}>{label}</Text>
      <Text
        style={[styles.value, { color: palette.textPrimary }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {display}
      </Text>
    </View>
  );
}

export function BranchHomeMetrics({
  report,
}: {
  report: PastorHomeWeekReport | null;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const attendance = report?.attendance;
  const finance = report?.finance;
  const currency = finance?.currency ?? "NGN";


  return (
    <View style={styles.root}>
      <Text style={[styles.section, { color: palette.textMuted }]}>This week</Text>
      <SurfaceCard style={styles.card}>
        <View style={styles.row}>
          <MetricCell label="Men" value={attendance?.menCount} />
          <MetricCell label="Women" value={attendance?.womenCount} />
          <MetricCell label="Youth" value={attendance?.youthCount} />
          <MetricCell label="Children" value={attendance?.childrenCount} />
        </View>
        <View style={[styles.divider, { backgroundColor: palette.borderSubtle }]} />
        <View style={styles.row}>
          <MetricCell label="Tithe" value={finance?.tithe} money currency={currency} />
          <MetricCell label="Offering" value={finance?.offering} money currency={currency} />
          <MetricCell
            label="Total"
            value={
              finance
                ? finance.tithe + finance.offering + finance.other
                : undefined
            }
            money
            currency={currency}
          />
        </View>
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
    gap: spacing.sm,
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  cell: {
    flex: 1,
    minWidth: 0,
    backgroundColor: palette.bgSubtle,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: 4,
  },
  label: {
    ...typography.caption,
    color: palette.textMuted,
  },
  value: {
    ...typography.callout,
    color: palette.textPrimary,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: palette.borderSubtle,
  },
});
