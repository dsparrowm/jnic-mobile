import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  sortBranchesForReview,
  type ReportCountSummary,
  type ZoneReportBranchRow,
} from "@repo/types";
import { StatusPill } from "@/src/components/premium/controls";
import { SurfaceCard } from "@/src/components/premium/screen";
import { formatCount, formatMoney } from "@/src/lib/format";
import { spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

import { submissionLabel, submissionTone } from "./status";

export function CountSummary({ summary }: { summary: ReportCountSummary }) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.counts}>
      <Count label="Branches" value={summary.total} />
      <Count label="Submitted" value={summary.submitted} />
      <Count label="Pending" value={summary.pending} />
      <Count label="Missed" value={summary.missed} />
    </View>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.count}>
      <Text style={styles.countValue}>{value}</Text>
      <Text style={styles.countLabel}>{label}</Text>
    </View>
  );
}

export function BranchRows({
  branches,
  onOpenReport,
}: {
  branches: ZoneReportBranchRow[];
  onOpenReport: (reportId: string) => void;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.list}>
      {sortBranchesForReview(branches).map((row) => {
        const report = row.report;
        const people = report?.attendance
          ? report.attendance.adultCount +
            report.attendance.teenageCount +
            report.attendance.childrenCount +
            report.attendance.menCount +
            report.attendance.womenCount +
            report.attendance.youthCount
          : null;
        const income = report?.finance
          ? report.finance.tithe + report.finance.offering + report.finance.other
          : null;
        return (
          <Pressable
            key={row.branch.id}
            accessibilityRole={report ? "button" : undefined}
            accessibilityLabel={`${row.branch.name}, ${submissionLabel(row.submissionState)}`}
            disabled={!report}
            onPress={() => {
              if (report) onOpenReport(report.id);
            }}
            style={({ pressed }) => [styles.row, pressed && report && styles.pressed]}
          >
            <View style={styles.rowCopy}>
              <Text style={styles.branch}>{row.branch.name}</Text>
              <Text style={styles.meta}>
                {report
                  ? `${formatCount(people ?? 0)} people · ${formatMoney(income ?? 0, report.finance?.currency)}`
                  : "No report yet"}
              </Text>
            </View>
            <StatusPill
              label={row.missed ? "Late" : submissionLabel(row.submissionState)}
              tone={row.missed ? "danger" : submissionTone(row.submissionState)}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

export function SummaryStrip({ summary }: { summary: ReportCountSummary }) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <SurfaceCard style={styles.strip}>
      <CountSummary summary={summary} />
    </SurfaceCard>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  counts: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  count: {
    flex: 1,
    alignItems: "center",
  },
  countValue: {
    ...typography.title3,
    color: palette.textPrimary,
  },
  countLabel: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: 2,
  },
  strip: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  list: {
    backgroundColor: palette.bgSurface,
    borderRadius: 16,
    overflow: "hidden",
  },
  row: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
    gap: spacing.sm,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
  },
  branch: {
    ...typography.bodyStrong,
    color: palette.textPrimary,
  },
  meta: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.85,
  },
});
