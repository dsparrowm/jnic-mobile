import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  api,
  ApiError,
  type MonthlySummaryRecord,
} from "@/src/lib/api";
import { useAuth } from "@/src/lib/session";
import {
  isHqUser,
  isRegionalPastor,
  isStatePastor,
  isZonalPastor,
} from "@/src/lib/auth";
import { showAppAlert } from "@/src/components/premium/app-alert";
import { EmptyState, Field, GhostButton, PrimaryButton } from "@/src/components/ui";
import { BottomSheet } from "@/src/components/premium/bottom-sheet";
import { SheetHeader } from "@/src/components/premium/sheet-header";
import { MonthPicker, StatusPill } from "@/src/components/premium/controls";
import { PremiumHeader, SectionHeader } from "@/src/components/premium/screen";
import { InlineNotice, ScreenSkeleton } from "@/src/components/premium/states";
import { formatCount, formatMoney } from "@/src/lib/format";
import { fonts, layout, radius, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type SummaryListRow =
  | { type: "section"; id: string; title: string; meta?: string }
  | { type: "summary"; id: string; item: MonthlySummaryRecord };

export default function SummariesScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const now = new Date();
  const router = useRouter();
  const { user } = useAuth();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [items, setItems] = useState<MonthlySummaryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filing, setFiling] = useState<MonthlySummaryRecord | null>(null);
  const [reviewing, setReviewing] = useState<MonthlySummaryRecord | null>(null);
  const [newChurches, setNewChurches] = useState("");
  const [welfareNote, setWelfareNote] = useState("");
  const [plansNote, setPlansNote] = useState("");
  const [saving, setSaving] = useState(false);

  // Acting seats: a higher-scope pastor carrying a lower scope id files for it
  // (e.g. a regional pastor with a stateId files that state's B4).
  function canFile(item: MonthlySummaryRecord): boolean {
    if (!user) return false;
    if (item.filing?.filedAt) return false;
    if (item.scopeType === "ZONE") {
      return isZonalPastor(user) && user.zoneId === item.scopeId;
    }
    if (item.scopeType === "STATE") {
      return isStatePastor(user) && user.stateId === item.scopeId;
    }
    if (item.scopeType === "REGION") {
      return isRegionalPastor(user) && user.regionId === item.scopeId;
    }
    if (item.scopeType === "HQ") {
      return isHqUser(user) && item.status !== "APPROVED";
    }
    return false;
  }

  function ownsScope(item: MonthlySummaryRecord): boolean {
    if (item.scopeRelation) return item.scopeRelation === "own";
    if (item.scopeType === "ZONE") return isZonalPastor(user) && user?.zoneId === item.scopeId;
    if (item.scopeType === "STATE") return isStatePastor(user) && user?.stateId === item.scopeId;
    if (item.scopeType === "REGION") return isRegionalPastor(user) && user?.regionId === item.scopeId;
    return item.scopeType === "HQ" && isHqUser(user);
  }

  function scopeLabel(item: MonthlySummaryRecord): string {
    if (item.scopeType === "ZONE") return "Zone";
    if (item.scopeType === "STATE") return "State";
    if (item.scopeType === "REGION") return "Region";
    if (item.scopeType === "BRANCH") return "Branch";
    return "National";
  }

  function statusLabel(item: MonthlySummaryRecord): string {
    if (item.scopeType === "HQ") {
      if (!item.filing?.filedAt) return "B4 due";
      return item.status === "APPROVED" ? "Approved" : "Awaiting lead approval";
    }
    return item.filing?.filedAt ? "B4 filed" : "B4 due";
  }

  function statusTone(item: MonthlySummaryRecord): "success" | "warning" {
    if (item.scopeType === "HQ") {
      return item.filing?.filedAt && item.status === "APPROVED" ? "success" : "warning";
    }
    return item.filing?.filedAt ? "success" : "warning";
  }

  function totalAttendance(item: MonthlySummaryRecord): number {
    const t = item.totals;
    if (!t) return 0;
    const n = (k: string) => Number(t[k] ?? 0) || 0;
    return n("adult") + n("teenage") + n("children") + n("men") + n("women") + n("youth");
  }

  function totalIncome(item: MonthlySummaryRecord): number {
    const t = item.totals;
    if (!t) return 0;
    const n = (k: string) => Number(t[k] ?? 0) || 0;
    return n("tithe") + n("offering") + n("other");
  }

  function currency(item: MonthlySummaryRecord): string | undefined {
    const value = item.totals?.currency;
    return typeof value === "string" ? value : undefined;
  }

  function openFiling(item: MonthlySummaryRecord) {
    setFiling(item);
    setNewChurches(
      item.filing?.newChurches ? String(item.filing.newChurches) : "",
    );
    setWelfareNote(item.filing?.welfareNote ?? "");
    setPlansNote(item.filing?.plansNote ?? "");
  }

  async function sendFiling() {
    if (!filing) return;
    setSaving(true);
    try {
      await api.fileMonthlySummary(filing.id, {
        newChurches: newChurches.trim() ? Number(newChurches.trim()) : undefined,
        welfareNote: welfareNote.trim() || undefined,
        plansNote: plansNote.trim() || undefined,
      });
      setFiling(null);
      await load();
    } catch (err) {
      void showAppAlert(
        "Could not file",
        err instanceof ApiError ? err.message : "Check your entries and retry.",
      );
    } finally {
      setSaving(false);
    }
  }

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.listMonthlySummaries(month, year);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load summaries");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, year]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  function shiftMonth(delta: number) {
    const d = new Date(year, month - 1 + delta, 1);
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
  }

  function renderSummaryCard(item: MonthlySummaryRecord) {
    const people = totalAttendance(item);
    const income = totalIncome(item);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Review ${item.scopeName ?? item.scopeType} monthly report`}
        onPress={() => setReviewing(item)}
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      >
        <View style={styles.rowTop}>
          <Text style={styles.cardTitle}>
            {item.scopeName ?? item.scopeType}
          </Text>
          <StatusPill label={statusLabel(item)} tone={statusTone(item)} />
        </View>
        <Text style={styles.cardMeta}>
          {scopeLabel(item)} · {MONTH_NAMES[item.month - 1]} {item.year}
          {item.reportingRate != null
            ? ` · ${item.reportingRate}% branches reported`
            : ""}
        </Text>
        {item.scopeType !== "BRANCH" ? (
          <Text style={styles.filingLine}>
            {item.filing?.filedAt
              ? `B4 filed by ${item.filing.filedByName ?? "scope pastor"}`
              : ownsScope(item)
                ? "Your B4 is not filed"
                : "B4 not filed"}
          </Text>
        ) : null}
        <Text style={styles.cardFigures}>
          {people > 0 ? `${formatCount(people)} attendance` : ""}
          {people > 0 && income > 0 ? " · " : ""}
          {income > 0 ? formatMoney(income, currency(item)) : ""}
        </Text>
        <Text style={styles.reviewHint}>Tap to review details</Text>
        {canFile(item) ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="File B4 summary"
            onPress={() => openFiling(item)}
            style={styles.fileBtn}
          >
            <Text style={styles.fileBtnText}>File B4</Text>
          </Pressable>
        ) : null}
      </Pressable>
    );
  }

  const ownItems = items.filter(ownsScope);
  const incomingItems = items.filter((item) => !ownsScope(item));
  const listRows: SummaryListRow[] = [
    ...(ownItems.length > 0
      ? [
          {
            type: "section" as const,
            id: "section-own",
            title: "Your territory",
            meta: "File here",
          },
        ]
      : []),
    ...ownItems.map((item) => ({
      type: "summary" as const,
      id: item.id,
      item,
    })),
    ...(incomingItems.length > 0
      ? [
          {
            type: "section" as const,
            id: "section-incoming",
            title: "Incoming filings",
            meta: "Review lower territories",
          },
        ]
      : []),
    ...incomingItems.map((item) => ({
      type: "summary" as const,
      id: item.id,
      item,
    })),
  ];

  return (
    <View style={styles.root}>
      <PremiumHeader
        title="Monthly reports"
        subtitle={
          isHqUser(user)
            ? "National monthly rollups"
            : "Territory B4 consolidation · due by the 7th"
        }
        icon="stats-chart"
        right={
          isHqUser(user) ? (
            <Pressable
              onPress={() => router.push("/council" as never)}
              style={styles.councilLink}
            >
              <Text style={styles.councilLinkText}>Council</Text>
            </Pressable>
          ) : (
            <StatusPill label={`${items.length} scopes`} tone="info" />
          )
        }
      />
      <MonthPicker
        month={month}
        year={year}
        monthNames={MONTH_NAMES}
        onPrevious={() => shiftMonth(-1)}
        onNext={() => shiftMonth(1)}
      />

      {error ? <InlineNotice message={error} /> : null}

      {loading ? (
        <ScreenSkeleton rows={4} />
      ) : (
        <FlatList
          data={listRows}
          keyExtractor={(row) => row.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
              tintColor={palette.gold}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title="No summaries"
              body="Nothing rolled up for this month yet."
            />
          }
          renderItem={({ item: row }) =>
            row.type === "section" ? (
              <SectionHeader title={row.title} meta={row.meta} />
            ) : (
              renderSummaryCard(row.item)
            )
          }
          contentContainerStyle={{ paddingVertical: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm }}
        />
      )}

      <BottomSheet
        visible={!!reviewing}
        onClose={() => setReviewing(null)}
        scrollable
        footer={
          reviewing && canFile(reviewing) ? (
            <PrimaryButton
              label="File B4 report"
              onPress={() => {
                const item = reviewing;
                setReviewing(null);
                openFiling(item);
              }}
            />
          ) : null
        }
      >
        {reviewing ? (
          <View style={styles.filingSheet}>
            <SheetHeader
              title={reviewing.scopeName ?? reviewing.scopeType}
              subtitle={`${scopeLabel(reviewing)} B4 · ${MONTH_NAMES[reviewing.month - 1]} ${reviewing.year}`}
              onClose={() => setReviewing(null)}
            />
            <View style={styles.detailStatusRow}>
              <StatusPill label={statusLabel(reviewing)} tone={statusTone(reviewing)} />
              <Text style={styles.cardMeta}>
                {reviewing.reportingRate != null
                  ? `${reviewing.reportingRate}% branches reported`
                  : "Reporting rate unavailable"}
              </Text>
            </View>

            <Text style={styles.detailLabel}>Monthly position</Text>
            <Text style={styles.detailText}>
              {formatCount(totalAttendance(reviewing))} attendance
              {totalIncome(reviewing) > 0
                ? ` · ${formatMoney(totalIncome(reviewing), currency(reviewing))}`
                : ""}
            </Text>

            <Text style={styles.detailLabel}>B4 filing</Text>
            {reviewing.filing?.filedAt ? (
              <>
                <Text style={styles.detailText}>
                  Filed by {reviewing.filing.filedByName ?? "scope pastor"}
                </Text>
                <Text style={styles.detailLabel}>New churches planted</Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.newChurches ?? 0}
                </Text>
                <Text style={styles.detailLabel}>Welfare notes</Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.welfareNote?.trim() || "No welfare note supplied."}
                </Text>
                <Text style={styles.detailLabel}>Plans</Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.plansNote?.trim() || "No plans supplied."}
                </Text>
              </>
            ) : (
              <Text style={styles.detailText}>
                {ownsScope(reviewing)
                  ? "Your B4 has not been filed yet. Use the action below when you are ready."
                  : "The pastor responsible for this territory has not filed B4 yet."}
              </Text>
            )}
          </View>
        ) : null}
      </BottomSheet>

      <BottomSheet
        visible={!!filing}
        onClose={() => setFiling(null)}
        scrollable
        footer={
          filing ? (
            <>
              <PrimaryButton
                label={saving ? "Filing…" : "File B4 report"}
                onPress={sendFiling}
                loading={saving}
              />
              <GhostButton label="Cancel" onPress={() => setFiling(null)} />
            </>
          ) : null
        }
      >
        {filing ? (
          <View style={styles.filingSheet}>
            <SheetHeader
              title="File B4 report"
              subtitle={`${filing.scopeName ?? filing.scopeType} · ${MONTH_NAMES[filing.month - 1]} ${filing.year}`}
              onClose={() => setFiling(null)}
            />
            <Field
              label="New churches planted"
              value={newChurches}
              onChangeText={setNewChurches}
              keyboardType="number-pad"
              placeholder="0"
            />
            <Field
              label="Welfare notes"
              value={welfareNote}
              onChangeText={setWelfareNote}
              multiline
              placeholder="Pastoral care, welfare concerns…"
            />
            <Field
              label="Plans for next month"
              value={plansNote}
              onChangeText={setPlansNote}
              multiline
              placeholder="Outreaches, openings, initiatives…"
            />
          </View>
        ) : null}
      </BottomSheet>
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.bgBase,
    paddingHorizontal: layout.screenPad,
    paddingTop: spacing.xs,
  },
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
    backgroundColor: palette.bgSurface,
    borderRadius: radius.lg,
    padding: spacing.sm,
  },
  monthCenter: { alignItems: "center" },
  monthLabel: {
    ...typography.title3,
    color: palette.textPrimary,
  },
  yearLabel: {
    ...typography.caption,
    color: palette.textMuted,
  },
  monthBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.bgSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  monthBtnText: {
    fontSize: 22,
    color: palette.textPrimary,
    fontWeight: "600",
  },
  row: {
    backgroundColor: palette.bgSurface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  rowPressed: {
    backgroundColor: palette.bgSubtle,
  },
  reviewHint: {
    ...typography.caption,
    color: palette.goldText,
    marginTop: spacing.xs,
  },
  detailStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  detailLabel: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  detailText: {
    ...typography.body,
    color: palette.textPrimary,
    lineHeight: 22,
  },
  rowTop: {
    minHeight: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  rowFirst: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  rowLast: {
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
  },
  cardTitle: {
    ...typography.bodyStrong,
    color: palette.textPrimary,
  },
  cardMeta: {
    ...typography.footnote,
    marginTop: 4,
    color: palette.textMuted,
  },
  cardFigures: {
    fontFamily: fonts.display,
    fontSize: 17,
    lineHeight: 21,
    color: palette.textPrimary,
    marginTop: spacing.sm,
  },
  error: {
    ...typography.footnote,
    color: palette.error,
    marginBottom: spacing.sm,
  },
  councilLink: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  councilLinkText: {
    ...typography.bodyStrong,
    color: palette.goldText,
  },
  filingLine: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: 4,
  },
  fileBtn: {
    alignSelf: "flex-start",
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: palette.gold,
  },
  fileBtnText: {
    ...typography.caption,
    fontWeight: "700",
    color: palette.goldForeground,
  },
  filingSheet: {
    gap: spacing.sm,
  },
});
