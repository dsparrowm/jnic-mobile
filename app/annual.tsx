import { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { KeyboardAwareScrollView, PrimaryButton } from "@/src/components/ui";
import {
  api,
  ApiError,
  type AnnualConsolidationMonth,
  type AnnualConsolidationResponse,
} from "@/src/lib/api";
import { formatCount, formatMoney } from "@/src/lib/format";
import { SectionHeader, SurfaceCard } from "@/src/components/premium/screen";
import { EmptyPanel, InlineNotice, ScreenSkeleton } from "@/src/components/premium/states";
import { StatusPill } from "@/src/components/premium/controls";
import { WeeklyStackBar } from "@/src/components/weekly/stack-bar";
import { spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

function scopeLabel(scopeType: string): string {
  if (scopeType === "HQ") return "National";
  if (scopeType === "REGION") return "Region";
  if (scopeType === "STATE") return "State";
  if (scopeType === "ZONE") return "Zone";
  return scopeType;
}

function shareText(data: AnnualConsolidationResponse): string {
  const lines = [
    "JNIC Annual Territorial Consolidation",
    `${data.scopeName} · ${data.year}`,
    "",
    `Total attendance: ${formatCount(data.totals.attendance)}`,
    `First-time visitors: ${formatCount(data.totals.visitors)}`,
    `New converts: ${formatCount(data.totals.converts)}`,
    `New members: ${formatCount(data.totals.newMembers)}`,
    `New churches/outreaches: ${formatCount(data.totals.newChurches)}`,
    `Income: ${formatMoney(data.totals.income, data.currency)}`,
    `Pastor transfers: ${formatCount(data.totals.pastorTransfers)}`,
    `Pastoral vacancies: ${formatCount(data.totals.pastorVacancies)}`,
    `Welfare cases: ${formatCount(data.totals.welfareCasesResolved)} resolved / ${formatCount(data.totals.welfareCasesOpen)} reported open`,
    "",
    `B4 filing compliance: ${data.compliance.monthsFiled}/${data.compliance.monthsDue} months filed (${data.compliance.filingRate ?? 0}%)`,
    "",
    "Quarterly totals:",
    ...data.quarters.map(
      (quarter) =>
        `${quarter.label}: ${formatCount(quarter.attendance)} attendance · ${formatCount(quarter.converts)} converts · ${formatMoney(quarter.income, data.currency)} · ${formatCount(quarter.newChurches)} new churches`,
    ),
    "",
    `Generated ${new Date(data.generatedAt).toLocaleDateString()}`,
  ];
  return lines.join("\n");
}

export default function AnnualConsolidationScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState<AnnualConsolidationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api.getAnnualConsolidation(year));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load annual consolidation.");
      setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [year]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  async function exportSummary() {
    if (!data) return;
    setSharing(true);
    try {
      await Share.share({ message: shareText(data) });
    } catch {
      // User cancelled or the platform share sheet is unavailable.
    } finally {
      setSharing(false);
    }
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <WeeklyStackBar
        title="Annual consolidation"
        subtitle="Territorial year in review"
      />

      <View style={styles.yearRow}>
        <Pressable style={styles.yearButton} onPress={() => setYear((value) => value - 1)}>
          <Ionicons name="chevron-back" size={18} color={palette.textPrimary} />
          <Text style={styles.yearButtonText}>{year - 1}</Text>
        </Pressable>
        <View style={styles.yearCenter}>
          <Text style={styles.yearTitle}>{year}</Text>
          <Text style={styles.yearCaption}>Approved monthly data only</Text>
        </View>
        <Pressable style={styles.yearButton} onPress={() => setYear((value) => value + 1)}>
          <Text style={styles.yearButtonText}>{year + 1}</Text>
          <Ionicons name="chevron-forward" size={18} color={palette.textPrimary} />
        </Pressable>
      </View>

      {error ? <InlineNotice message={error} /> : null}

      {loading && !data ? (
        <ScreenSkeleton rows={4} />
      ) : !data ? (
        <EmptyPanel
          icon="calendar-outline"
          title="No annual consolidation"
          body="Annual territorial data will appear here when monthly summaries are available for this scope."
        />
      ) : (
        <KeyboardAwareScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + insets.bottom }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
              tintColor={palette.gold}
              colors={[palette.gold]}
            />
          }
        >
          <SurfaceCard style={styles.heroCard}>
            <Text style={styles.kicker}>{scopeLabel(data.scopeType)}</Text>
            <Text style={styles.heroTitle}>{data.scopeName}</Text>
            <Text style={styles.heroSubtitle}>{data.label}</Text>
            <View style={styles.statGrid}>
              <Stat label="Attendance" value={formatCount(data.totals.attendance)} />
              <Stat label="Converts" value={formatCount(data.totals.converts)} />
              <Stat label="Visitors" value={formatCount(data.totals.visitors)} />
              <Stat label="Income" value={formatMoney(data.totals.income, data.currency)} />
              <Stat label="New churches" value={formatCount(data.totals.newChurches)} />
              <Stat label="New members" value={formatCount(data.totals.newMembers)} />
            </View>
          </SurfaceCard>

          {data.compliance.monthsWithApprovedData === 0 ? (
            <SurfaceCard style={styles.card}>
              <Text style={styles.cardTitle}>Waiting for approved monthly data</Text>
              <Text style={styles.bodyText}>
                This annual review is deliberately built from approved monthly summaries. Approve the monthly national or territorial summaries before using it for conference presentation.
              </Text>
            </SurfaceCard>
          ) : null}

          <SectionHeader title="Filing compliance" />
          <SurfaceCard style={styles.card}>
            <View style={styles.complianceRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Monthly B4 filings</Text>
                <Text style={styles.bodyText}>
                  {data.compliance.monthsFiled} of {data.compliance.monthsDue} completed months filed
                </Text>
              </View>
              <StatusPill
                label={`${data.compliance.filingRate ?? 0}%`}
                tone={(data.compliance.filingRate ?? 0) >= 80 ? "success" : (data.compliance.filingRate ?? 0) >= 50 ? "info" : "warning"}
              />
            </View>
            <Text style={styles.metaText}>
              {data.compliance.monthsWithApprovedData} {data.compliance.monthsWithApprovedData === 1 ? "month" : "months"} {data.compliance.monthsWithApprovedData === 1 ? "has" : "have"} approved underlying summary data.
            </Text>
          </SurfaceCard>

          <SectionHeader title="Quarterly picture" />
          <View style={styles.quarterGrid}>
            {data.quarters.map((quarter) => (
              <SurfaceCard key={quarter.label} style={styles.quarterCard}>
                <Text style={styles.kicker}>{quarter.label}</Text>
                <Text style={styles.quarterValue}>{formatCount(quarter.attendance)}</Text>
                <Text style={styles.metaText}>attendance</Text>
                <Text style={styles.bodyText}>
                  {formatCount(quarter.converts)} converts · {formatMoney(quarter.income, data.currency)}
                </Text>
                <Text style={styles.metaText}>
                  {quarter.monthsFiled}/{quarter.monthsDue} B4 filed · {formatCount(quarter.newChurches)} new churches
                </Text>
              </SurfaceCard>
            ))}
          </View>

          <SectionHeader title="Monthly detail" />
          <SurfaceCard style={styles.card}>
            {data.months.length === 0 ? (
              <Text style={styles.bodyText}>No completed months in this year yet.</Text>
            ) : (
              data.months.map((month, index) => (
                <MonthRow key={month.month} month={month} currency={data.currency} divider={index > 0} />
              ))
            )}
          </SurfaceCard>

          <SurfaceCard style={styles.card}>
            <Text style={styles.cardTitle}>Conference export</Text>
            <Text style={styles.bodyText}>
              Share a plain-text annual summary with the secretariat or include it in conference materials. Sensitive confidential notes are intentionally excluded.
            </Text>
            <PrimaryButton
              label={sharing ? "Opening share sheet…" : "Share annual summary"}
              loading={sharing}
              onPress={() => void exportSummary()}
            />
          </SurfaceCard>
        </KeyboardAwareScrollView>
      )}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function MonthRow({
  month,
  currency,
  divider,
}: {
  month: AnnualConsolidationMonth;
  currency: string;
  divider: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View style={[styles.monthRow, divider && styles.monthDivider]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.monthName}>{month.monthLabel}</Text>
        <Text style={styles.metaText}>
          {month.hasApprovedData
            ? `${formatCount(month.attendance)} attendance · ${formatCount(month.converts)} converts · ${formatMoney(month.income, currency)}`
            : "No approved monthly summary"}
        </Text>
        <Text style={styles.metaText}>
          {month.filed
            ? `B4 filed by ${month.filedByName ?? "scope pastor"}`
            : "B4 not filed"}
        </Text>
      </View>
      <Ionicons
        name={month.filed ? "checkmark-circle" : month.hasApprovedData ? "time-outline" : "ellipse-outline"}
        size={18}
        color={month.filed ? palette.success : palette.textMuted}
      />
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bgBase },
  shareButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.bgSurface,
  },
  yearRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  yearButton: {
    minHeight: 40,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    backgroundColor: palette.bgSurface,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  yearButtonText: { ...typography.footnote, color: palette.textPrimary },
  yearCenter: { alignItems: "center" },
  yearTitle: { ...typography.title2, color: palette.textPrimary },
  yearCaption: { ...typography.caption, color: palette.textMuted },
  content: { paddingHorizontal: spacing.lg, gap: spacing.md },
  heroCard: { padding: spacing.lg, gap: spacing.xs },
  card: { padding: spacing.md, gap: spacing.sm },
  kicker: {
    ...typography.caption,
    color: palette.goldText,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  heroTitle: { ...typography.title1, color: palette.textPrimary },
  heroSubtitle: { ...typography.body, color: palette.textMuted },
  cardTitle: { ...typography.bodyStrong, color: palette.textPrimary },
  bodyText: { ...typography.body, color: palette.textPrimary, lineHeight: 21 },
  metaText: { ...typography.footnote, color: palette.textMuted, lineHeight: 18 },
  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginTop: spacing.sm },
  stat: { minWidth: 92, gap: 2 },
  statValue: { ...typography.title3, color: palette.textPrimary },
  statLabel: {
    ...typography.caption,
    color: palette.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  complianceRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  quarterGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  quarterCard: { width: "48%", padding: spacing.md, gap: 3 },
  quarterValue: { ...typography.title2, color: palette.textPrimary },
  monthRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xs },
  monthDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.borderSubtle },
  monthName: { ...typography.body, color: palette.textPrimary },
});
