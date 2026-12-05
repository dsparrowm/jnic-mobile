import { StyleSheet, Text, View } from "react-native";
import type {
  WeeklyReportAttendance,
  WeeklyReportFinance,
  ZoneSummaryResponse,
} from "@repo/types";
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

export function ScopeHomeMetrics({
  section,
  attendance,
  finance,
}: {
  section: string;
  attendance: WeeklyReportAttendance;
  finance: WeeklyReportFinance;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const currency = finance.currency;


  return (
    <View style={styles.root}>
      <Text style={[styles.section, { color: palette.textMuted }]}>{section}</Text>
      <SurfaceCard style={styles.card}>
        <View style={styles.row}>
          <MetricCell label="Men" value={attendance.menCount} />
          <MetricCell label="Women" value={attendance.womenCount} />
          <MetricCell label="Youth" value={attendance.youthCount} />
          <MetricCell label="Children" value={attendance.childrenCount} />
        </View>
        <View style={[styles.divider, { backgroundColor: palette.borderSubtle }]} />
        <View style={styles.row}>
          <MetricCell label="Tithe" value={finance.tithe} money currency={currency} />
          <MetricCell
            label="Offering"
            value={finance.offering}
            money
            currency={currency}
          />
          <MetricCell
            label="Total"
            value={finance.tithe + finance.offering + finance.other}
            money
            currency={currency}
          />
        </View>
      </SurfaceCard>
    </View>
  );
}

export function ZoneHomeMetrics({ zone }: { zone: ZoneSummaryResponse }) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <ScopeHomeMetrics
      section={`This week · ${zone.zone.name}`}
      attendance={zone.totals.attendance}
      finance={zone.totals.finance}
    />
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
