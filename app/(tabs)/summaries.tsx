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
  const filingMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const [month, setMonth] = useState(filingMonth.getMonth() + 1);
  const [year, setYear] = useState(filingMonth.getFullYear());
  const [items, setItems] = useState<MonthlySummaryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filing, setFiling] = useState<MonthlySummaryRecord | null>(null);
  const [reviewing, setReviewing] = useState<MonthlySummaryRecord | null>(null);
  const [newChurches, setNewChurches] = useState("");
  const [newMembers, setNewMembers] = useState("");
  const [outreachNote, setOutreachNote] = useState("");
  const [pastorTransfers, setPastorTransfers] = useState("");
  const [pastorVacancies, setPastorVacancies] = useState("");
  const [personnelNote, setPersonnelNote] = useState("");
  const [welfareCasesOpen, setWelfareCasesOpen] = useState("");
  const [welfareCasesResolved, setWelfareCasesResolved] = useState("");
  const [welfareNote, setWelfareNote] = useState("");
  const [challengesNote, setChallengesNote] = useState("");
  const [supportRequestNote, setSupportRequestNote] = useState("");
  const [sensitiveNote, setSensitiveNote] = useState("");
  const [plansNote, setPlansNote] = useState("");
  const [saving, setSaving] = useState(false);

  function filingOpen(item: MonthlySummaryRecord): boolean {
    return Date.now() >= Date.UTC(item.year, item.month, 1);
  }

  // Acting seats: a higher-scope pastor carrying a lower scope id files for it
  // (e.g. a regional pastor with a stateId files that state's B4).
  function canFile(item: MonthlySummaryRecord): boolean {
    if (!user) return false;
    if (!filingOpen(item)) return false;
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
    if (!filingOpen(item) && !item.filing?.filedAt) return "Month in progress";
    if (item.scopeType === "HQ") {
      if (!item.filing?.filedAt) return "B4 due";
      return item.status === "APPROVED" ? "Approved" : "Awaiting lead approval";
    }
    return item.filing?.filedAt ? "B4 filed" : "B4 due";
  }

  function statusTone(item: MonthlySummaryRecord): "success" | "warning" | "info" {
    if (!filingOpen(item) && !item.filing?.filedAt) return "info";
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
    const filingData = item.filing;
    const count = (value?: number) => (value ? String(value) : "");
    setFiling(item);
    setNewChurches(count(filingData?.newChurches));
    setNewMembers(count(filingData?.newMembers));
    setOutreachNote(filingData?.outreachNote ?? "");
    setPastorTransfers(count(filingData?.pastorTransfers));
    setPastorVacancies(count(filingData?.pastorVacancies));
    setPersonnelNote(filingData?.personnelNote ?? "");
    setWelfareCasesOpen(count(filingData?.welfareCasesOpen));
    setWelfareCasesResolved(count(filingData?.welfareCasesResolved));
    setWelfareNote(filingData?.welfareNote ?? "");
    setChallengesNote(filingData?.challengesNote ?? "");
    setSupportRequestNote(filingData?.supportRequestNote ?? "");
    setSensitiveNote(filingData?.sensitiveNote ?? "");
    setPlansNote(filingData?.plansNote ?? "");
  }

  function countLabel(count: number, singular: string, plural?: string): string {
    return `${count} ${count === 1 ? singular : plural ?? `${singular}s`}`;
  }

  function optionalCount(value: string): number | undefined {
    return value.trim() ? Number(value.trim()) : undefined;
  }

  function optionalNote(value: string): string | undefined {
    return value.trim() || undefined;
  }

  async function sendFiling() {
    if (!filing) return;
    setSaving(true);
    try {
      await api.fileMonthlySummary(filing.id, {
        newChurches: optionalCount(newChurches),
        newMembers: optionalCount(newMembers),
        outreachNote: optionalNote(outreachNote),
        pastorTransfers: optionalCount(pastorTransfers),
        pastorVacancies: optionalCount(pastorVacancies),
        personnelNote: optionalNote(personnelNote),
        welfareCasesOpen: optionalCount(welfareCasesOpen),
        welfareCasesResolved: optionalCount(welfareCasesResolved),
        welfareNote: optionalNote(welfareNote),
        challengesNote: optionalNote(challengesNote),
        supportRequestNote: optionalNote(supportRequestNote),
        sensitiveNote: optionalNote(sensitiveNote),
        plansNote: optionalNote(plansNote),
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
                ? filingOpen(item)
                  ? "Your B4 is not filed"
                  : "B4 opens after month-end"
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
                <Text style={styles.detailLabel}>Growth and outreach</Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.newChurches ?? 0} new churches · {reviewing.filing.newMembers ?? 0} new members
                </Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.outreachNote?.trim() || "No outreach narrative supplied."}
                </Text>

                <Text style={styles.detailLabel}>Pastoral personnel</Text>
                <Text style={styles.detailText}>
                  {countLabel(reviewing.filing.pastorTransfers ?? 0, "transfer")} · {countLabel(reviewing.filing.pastorVacancies ?? 0, "vacancy", "vacancies")}
                </Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.personnelNote?.trim() || "No personnel movement note supplied."}
                </Text>

                <Text style={styles.detailLabel}>Welfare</Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.welfareCasesOpen ?? 0} open · {reviewing.filing.welfareCasesResolved ?? 0} resolved
                </Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.welfareNote?.trim() || "No welfare note supplied."}
                </Text>

                <Text style={styles.detailLabel}>Challenges and HQ support</Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.challengesNote?.trim() || "No challenges supplied."}
                </Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.supportRequestNote?.trim() || "No support request supplied."}
                </Text>

                <Text style={styles.detailLabel}>Confidential matters</Text>
                <Text style={styles.detailText}>
                  {reviewing.filing.sensitiveNote?.trim() || "No sensitive matter supplied."}
                </Text>

                <Text style={styles.detailLabel}>Plans for next quarter</Text>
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
            <Text style={styles.formSection}>Growth and outreach</Text>
            <Field
              label="New churches planted"
              value={newChurches}
              onChangeText={setNewChurches}
              keyboardType="number-pad"
              placeholder="0"
            />
            <Field
              label="New members"
              value={newMembers}
              onChangeText={setNewMembers}
              keyboardType="number-pad"
              placeholder="0"
            />
            <Field
              label="Outreach and church planting"
              value={outreachNote}
              onChangeText={setOutreachNote}
              multiline
              placeholder="New churches, outreach cells, mission work…"
            />

            <Text style={styles.formSection}>Pastoral personnel</Text>
            <Field
              label="Pastor transfers"
              value={pastorTransfers}
              onChangeText={setPastorTransfers}
              keyboardType="number-pad"
              placeholder="0"
            />
            <Field
              label="Vacant pastoral seats"
              value={pastorVacancies}
              onChangeText={setPastorVacancies}
              keyboardType="number-pad"
              placeholder="0"
            />
            <Field
              label="Personnel movement"
              value={personnelNote}
              onChangeText={setPersonnelNote}
              multiline
              placeholder="Transfers, vacancies, deployment needs…"
            />

            <Text style={styles.formSection}>Welfare</Text>
            <Field
              label="Open welfare cases"
              value={welfareCasesOpen}
              onChangeText={setWelfareCasesOpen}
              keyboardType="number-pad"
              placeholder="0"
            />
            <Field
              label="Resolved welfare cases"
              value={welfareCasesResolved}
              onChangeText={setWelfareCasesResolved}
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

            <Text style={styles.formSection}>Challenges and HQ support</Text>
            <Field
              label="Challenges"
              value={challengesNote}
              onChangeText={setChallengesNote}
              multiline
              placeholder="Major obstacles affecting the territory…"
            />
            <Field
              label="Support requested from HQ"
              value={supportRequestNote}
              onChangeText={setSupportRequestNote}
              multiline
              placeholder="Training, workers, materials, intervention…"
            />

            <Text style={styles.formSection}>Confidential matters</Text>
            <Text style={styles.formHelp}>
              Keep sensitive or disciplinary matters separate here. Avoid unnecessary identifying details.
            </Text>
            <Field
              label="Sensitive matters"
              value={sensitiveNote}
              onChangeText={setSensitiveNote}
              multiline
              placeholder="Confidential disciplinary or sensitive matters…"
            />

            <Text style={styles.formSection}>Next quarter</Text>
            <Field
              label="Plans for next quarter"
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
  formSection: {
    ...typography.caption,
    color: palette.goldText,
    fontWeight: "700",
    marginTop: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  formHelp: {
    ...typography.footnote,
    color: palette.textMuted,
    lineHeight: 18,
  },
  filingSheet: {
    gap: spacing.sm,
  },
});
