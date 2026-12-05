import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "@/src/components/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  api,
  ApiError,
  type CouncilActionKind,
  type CouncilActionRecord,
  type CouncilOwnerRecord,
  type CouncilWorkflowResponse,
  type QuarterlyCouncilResponse,
} from "@/src/lib/api";
import { SectionHeader, SurfaceCard } from "@/src/components/premium/screen";
import { EmptyPanel, InlineNotice, ScreenSkeleton } from "@/src/components/premium/states";
import { StatusPill } from "@/src/components/premium/controls";
import { WeeklyStackBar } from "@/src/components/weekly/stack-bar";
import { BottomSheet } from "@/src/components/premium/bottom-sheet";
import { SheetHeader } from "@/src/components/premium/sheet-header";
import { Field, GhostButton, PrimaryButton } from "@/src/components/ui";
import { formatCount, formatMoney, humanizeStatus } from "@/src/lib/format";
import { spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


const QUARTERS = [1, 2, 3, 4];

function actionKindLabel(kind: CouncilActionKind): string {
  if (kind === "DECISION") return "Decision";
  if (kind === "RESOLUTION") return "Resolution";
  return "Follow-up";
}

function actionStatusLabel(status: CouncilActionRecord["status"]): string {
  if (status === "IN_PROGRESS") return "In progress";
  if (status === "COMPLETED") return "Completed";
  return "Open";
}

function shortDate(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function endOfQuarterDate(quarter: number, year: number): string {
  return new Date(Date.UTC(year, quarter * 3, 0, 12)).toISOString().slice(0, 10);
}

function addDaysDate(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export default function CouncilScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const now = new Date();
  const [quarter, setQuarter] = useState(Math.floor(now.getMonth() / 3) + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState<QuarterlyCouncilResponse | null>(null);
  const [workflow, setWorkflow] = useState<CouncilWorkflowResponse | null>(null);
  const [owners, setOwners] = useState<CouncilOwnerRecord[]>([]);
  const [minutesDraft, setMinutesDraft] = useState("");
  const [editingMinutes, setEditingMinutes] = useState(false);
  const [addingAction, setAddingAction] = useState(false);
  const [selectedAction, setSelectedAction] = useState<CouncilActionRecord | null>(null);
  const [completingAction, setCompletingAction] = useState(false);
  const [completionNote, setCompletionNote] = useState("");
  const [actionKind, setActionKind] = useState<CouncilActionKind>("RESOLUTION");
  const [actionTitle, setActionTitle] = useState("");
  const [actionDetails, setActionDetails] = useState("");
  const [actionOwnerId, setActionOwnerId] = useState("");
  const [actionDueDate, setActionDueDate] = useState(addDaysDate(14));
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [councilData, workflowData] = await Promise.all([
        api.getQuarterlyCouncil(quarter, year),
        api.getCouncilWorkflow(quarter, year),
      ]);
      setData(councilData);
      setWorkflow(workflowData);
      setMinutesDraft(workflowData.meeting?.minutes ?? "");
      if (workflowData.canManage && owners.length === 0) {
        const ownerData = await api.listCouncilOwners();
        setOwners(ownerData.items);
        setActionOwnerId((current) => current || ownerData.items[0]?.id || "");
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not load council view",
      );
      setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [quarter, year, owners.length]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  function openAddAction() {
    setActionKind("RESOLUTION");
    setActionTitle("");
    setActionDetails("");
    setActionDueDate(addDaysDate(14));
    setAddingAction(true);
  }

  async function saveMinutes() {
    setSaving(true);
    try {
      const updated = await api.saveCouncilMinutes({ quarter, year, minutes: minutesDraft });
      setWorkflow(updated);
      setEditingMinutes(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save council minutes.");
    } finally {
      setSaving(false);
    }
  }

  async function createAction() {
    setSaving(true);
    try {
      const updated = await api.createCouncilAction({
        quarter,
        year,
        kind: actionKind,
        title: actionTitle.trim(),
        details: actionDetails.trim() || undefined,
        ownerId: actionOwnerId,
        dueDate: actionDueDate,
      });
      setWorkflow(updated);
      setAddingAction(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save this council action.");
    } finally {
      setSaving(false);
    }
  }

  async function markInProgress(action: CouncilActionRecord) {
    setSaving(true);
    try {
      const updated = await api.updateCouncilAction(action.id, { status: "IN_PROGRESS" });
      setWorkflow(updated);
      setSelectedAction(updated.actions.find((item) => item.id === action.id) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update this action.");
    } finally {
      setSaving(false);
    }
  }

  async function completeSelectedAction() {
    if (!selectedAction) return;
    setSaving(true);
    try {
      const updated = await api.updateCouncilAction(selectedAction.id, {
        status: "COMPLETED",
        completionNote: completionNote.trim(),
      });
      setWorkflow(updated);
      setSelectedAction(updated.actions.find((item) => item.id === selectedAction.id) ?? null);
      setCompletingAction(false);
      setCompletionNote("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not complete this action.");
    } finally {
      setSaving(false);
    }
  }

  const n = (k: string) => Number(data?.totals?.[k] ?? 0) || 0;
  const income = n("tithe") + n("offering") + n("other");
  const people = n("men") + n("women") + n("youth") + n("children");
  const currency =
    typeof data?.totals?.currency === "string" ? data.totals.currency : "NGN";

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <WeeklyStackBar
        title="Quarterly council"
        subtitle="B5 assembled view · Senior Pastor and council"
      />

      <View style={styles.quarterRow}>
        {QUARTERS.map((q) => (
          <Pressable
            key={q}
            onPress={() => setQuarter(q)}
            style={[styles.quarterChip, q === quarter && styles.quarterChipActive]}
          >
            <Text
              style={[
                styles.quarterChipText,
                q === quarter && styles.quarterChipTextActive,
              ]}
            >
              Q{q}
            </Text>
          </Pressable>
        ))}
        <Pressable
          onPress={() => setYear((y) => y - 1)}
          style={styles.quarterChip}
        >
          <Text style={styles.quarterChipText}>{year - 1}</Text>
        </Pressable>
        <Text style={styles.yearLabel}>{year}</Text>
        <Pressable
          onPress={() => setYear((y) => y + 1)}
          style={styles.quarterChip}
        >
          <Text style={styles.quarterChipText}>{year + 1}</Text>
        </Pressable>
      </View>

      {error ? <InlineNotice message={error} /> : null}

      {loading && !data ? (
        <ScreenSkeleton rows={4} />
      ) : !data ? (
        <EmptyPanel
          icon="albums-outline"
          title="No council data"
          body="Nothing has rolled up for this quarter yet."
        />
      ) : (
        <KeyboardAwareScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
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
        >
          <SurfaceCard style={styles.card}>
            <Text style={styles.cardTitle}>{data.label} totals</Text>
            <View style={styles.statRow}>
              <Stat label="Attendance" value={formatCount(people)} />
              <Stat label="Visitors" value={formatCount(n("visitors"))} />
              <Stat label="Converts" value={formatCount(n("converts"))} />
              <Stat label="New churches" value={formatCount(n("newChurches"))} />
              <Stat label="Income" value={formatMoney(income, currency)} />
            </View>
          </SurfaceCard>

          <SectionHeader title="Minutes and follow-up" />
          <SurfaceCard style={styles.card}>
            <View style={styles.sectionRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Council minutes</Text>
                <Text style={styles.monthMeta}>
                  {workflow?.meeting?.updatedAt
                    ? `Last updated ${shortDate(workflow.meeting.updatedAt)}`
                    : "No minutes recorded yet"}
                </Text>
              </View>
              {workflow?.canManage ? (
                <Pressable style={styles.smallAction} onPress={() => setEditingMinutes(true)}>
                  <Text style={styles.smallActionText}>
                    {workflow.meeting?.minutes ? "Edit" : "Record"}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <Text style={workflow?.meeting?.minutes ? styles.minutesText : styles.monthMeta}>
              {workflow?.meeting?.minutes ??
                "Minutes of the council will appear here once the secretariat records them."}
            </Text>
          </SurfaceCard>

          <SurfaceCard style={styles.card}>
            <View style={styles.sectionRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Decisions and resolutions</Text>
                <Text style={styles.monthMeta}>
                  Owners, deadlines and completion tracking
                </Text>
              </View>
              {workflow?.canManage ? (
                <Pressable style={styles.smallAction} onPress={openAddAction}>
                  <Text style={styles.smallActionText}>Add</Text>
                </Pressable>
              ) : null}
            </View>
            {(workflow?.actions ?? []).length === 0 ? (
              <Text style={styles.monthMeta}>
                No council actions recorded for this quarter yet.
              </Text>
            ) : (
              workflow?.actions.map((action, index) => (
                <Pressable
                  key={action.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${action.title}`}
                  onPress={() => setSelectedAction(action)}
                  style={[styles.monthRow, index > 0 && styles.monthDivider]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.actionKicker}>{actionKindLabel(action.kind)}</Text>
                    <Text style={styles.monthName}>{action.title}</Text>
                    <Text style={styles.monthMeta}>
                      {action.owner.name} · due {shortDate(action.dueDate)}
                    </Text>
                  </View>
                  <StatusPill
                    label={actionStatusLabel(action.status)}
                    tone={action.status === "COMPLETED" ? "success" : action.status === "IN_PROGRESS" ? "info" : "warning"}
                  />
                </Pressable>
              ))
            )}
          </SurfaceCard>

          {data.months.length > 0 ? (
            <>
              <SectionHeader title="Months" />
              <SurfaceCard style={styles.card}>
                {data.months.map((m, i) => {
                  const t = m.totals as Record<string, unknown>;
                  const mn = (k: string) => Number(t[k] ?? 0) || 0;
                  return (
                    <View
                      key={m.month}
                      style={[styles.monthRow, i > 0 && styles.monthDivider]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.monthName}>{m.monthLabel}</Text>
                        <Text style={styles.monthMeta}>
                          {formatCount(mn("men") + mn("women") + mn("youth") + mn("children"))} attendance
                          {m.filing.filed
                            ? ` · filed by ${m.filing.filedByName ?? "scope pastor"}`
                            : " · B4 not filed"}
                        </Text>
                      </View>
                      <StatusPill
                        label={humanizeStatus(m.status)}
                        tone={m.status === "APPROVED" ? "success" : "warning"}
                      />
                    </View>
                  );
                })}
              </SurfaceCard>
            </>
          ) : null}

          <SectionHeader title="Territory filings" />
          <SurfaceCard style={styles.card}>
            {data.territoryFilings.length === 0 ? (
              <Text style={styles.monthMeta}>No territory summaries yet.</Text>
            ) : (
              data.territoryFilings.map((f, i) => (
                <View
                  key={`${f.scopeType}-${f.scopeId}`}
                  style={[styles.monthRow, i > 0 && styles.monthDivider]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.monthName}>{f.scopeName}</Text>
                    <Text style={styles.monthMeta}>
                      {f.filed
                        ? `Filed by ${f.filedByName ?? "scope pastor"}`
                        : "Awaiting filing"}
                    </Text>
                  </View>
                  <Ionicons
                    name={f.filed ? "checkmark-circle" : "time-outline"}
                    size={18}
                    color={f.filed ? palette.success : palette.textMuted}
                  />
                </View>
              ))
            )}
          </SurfaceCard>

          <SectionHeader title="Directorate reports" />
          <SurfaceCard style={styles.card}>
            {data.directorateReports.length === 0 ? (
              <Text style={styles.monthMeta}>
                No directorate reports this quarter.
              </Text>
            ) : (
              data.directorateReports.map((d, i) => (
                <View
                  key={d.directorateId}
                  style={[styles.monthRow, i > 0 && styles.monthDivider]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.monthName}>{d.name}</Text>
                    <Text style={styles.monthMeta}>
                      {d.submitted} submitted · {d.reviewed} reviewed
                    </Text>
                  </View>
                </View>
              ))
            )}
          </SurfaceCard>
        </KeyboardAwareScrollView>
      )}

      <BottomSheet
        visible={editingMinutes}
        onClose={() => setEditingMinutes(false)}
        scrollable
        footer={
          <>
            <PrimaryButton
              label={saving ? "Saving…" : "Save minutes"}
              loading={saving}
              onPress={() => void saveMinutes()}
            />
            <GhostButton label="Cancel" onPress={() => setEditingMinutes(false)} />
          </>
        }
      >
        <View style={styles.sheetBody}>
          <SheetHeader
            title="Council minutes"
            subtitle={`Q${quarter} ${year}`}
            onClose={() => setEditingMinutes(false)}
          />
          <Field
            label="Minutes"
            value={minutesDraft}
            onChangeText={setMinutesDraft}
            multiline
            placeholder="Record opening, previous minutes, key discussions and closing decisions…"
          />
        </View>
      </BottomSheet>

      <BottomSheet
        visible={addingAction}
        onClose={() => setAddingAction(false)}
        scrollable
        footer={
          <>
            <PrimaryButton
              label={saving ? "Saving…" : "Save council action"}
              loading={saving}
              disabled={!actionTitle.trim() || !actionOwnerId || !actionDueDate.trim()}
              onPress={() => void createAction()}
            />
            <GhostButton label="Cancel" onPress={() => setAddingAction(false)} />
          </>
        }
      >
        <View style={styles.sheetBody}>
          <SheetHeader
            title="Add council action"
            subtitle={`Q${quarter} ${year}`}
            onClose={() => setAddingAction(false)}
          />
          <Text style={styles.inputLabel}>Type</Text>
          <View style={styles.choiceRow}>
            {(["DECISION", "RESOLUTION", "FOLLOW_UP"] as CouncilActionKind[]).map((kind) => (
              <Pressable
                key={kind}
                onPress={() => setActionKind(kind)}
                style={[styles.choiceChip, actionKind === kind && styles.choiceChipActive]}
              >
                <Text style={[styles.choiceChipText, actionKind === kind && styles.choiceChipTextActive]}>
                  {actionKindLabel(kind)}
                </Text>
              </Pressable>
            ))}
          </View>
          <Field label="Title" value={actionTitle} onChangeText={setActionTitle} placeholder="What was decided or assigned?" />
          <Field
            label="Details (optional)"
            value={actionDetails}
            onChangeText={setActionDetails}
            multiline
            placeholder="Add the context the owner needs…"
          />
          <Text style={styles.inputLabel}>Owner</Text>
          <View style={styles.choiceRow}>
            {owners.map((owner) => (
              <Pressable
                key={owner.id}
                onPress={() => setActionOwnerId(owner.id)}
                style={[styles.choiceChip, actionOwnerId === owner.id && styles.choiceChipActive]}
              >
                <Text style={[styles.choiceChipText, actionOwnerId === owner.id && styles.choiceChipTextActive]}>
                  {owner.name}
                </Text>
              </Pressable>
            ))}
          </View>
          <Field
            label="Deadline"
            value={actionDueDate}
            onChangeText={setActionDueDate}
            placeholder="YYYY-MM-DD"
            autoCapitalize="none"
          />
          <View style={styles.choiceRow}>
            {[
              ["2 weeks", addDaysDate(14)],
              ["1 month", addDaysDate(30)],
              ["Quarter end", endOfQuarterDate(quarter, year)],
            ].map(([label, date]) => (
              <Pressable key={label} onPress={() => setActionDueDate(date)} style={styles.choiceChip}>
                <Text style={styles.choiceChipText}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={!!selectedAction}
        onClose={() => setSelectedAction(null)}
        scrollable
        footer={
          selectedAction?.canUpdate && selectedAction.status !== "COMPLETED" ? (
            <>
              {selectedAction.status === "OPEN" ? (
                <PrimaryButton
                  label={saving ? "Updating…" : "Mark in progress"}
                  loading={saving}
                  onPress={() => void markInProgress(selectedAction)}
                />
              ) : null}
              <PrimaryButton
                label="Complete action"
                onPress={() => {
                  setCompletionNote("");
                  setCompletingAction(true);
                }}
              />
            </>
          ) : null
        }
      >
        {selectedAction ? (
          <View style={styles.sheetBody}>
            <SheetHeader
              title={selectedAction.title}
              subtitle={`${actionKindLabel(selectedAction.kind)} · ${selectedAction.owner.name}`}
              onClose={() => setSelectedAction(null)}
            />
            <StatusPill
              label={actionStatusLabel(selectedAction.status)}
              tone={selectedAction.status === "COMPLETED" ? "success" : selectedAction.status === "IN_PROGRESS" ? "info" : "warning"}
            />
            <Text style={styles.inputLabel}>Deadline</Text>
            <Text style={styles.minutesText}>{shortDate(selectedAction.dueDate)}</Text>
            {selectedAction.details ? (
              <>
                <Text style={styles.inputLabel}>Details</Text>
                <Text style={styles.minutesText}>{selectedAction.details}</Text>
              </>
            ) : null}
            {selectedAction.completionNote ? (
              <>
                <Text style={styles.inputLabel}>Completion</Text>
                <Text style={styles.minutesText}>
                  {selectedAction.completionNote}
                  {selectedAction.completedByName ? `
Completed by ${selectedAction.completedByName}` : ""}
                </Text>
              </>
            ) : null}
          </View>
        ) : null}
      </BottomSheet>

      <BottomSheet
        visible={completingAction}
        onClose={() => setCompletingAction(false)}
        scrollable
        footer={
          <>
            <PrimaryButton
              label={saving ? "Saving…" : "Mark completed"}
              loading={saving}
              disabled={!completionNote.trim()}
              onPress={() => void completeSelectedAction()}
            />
            <GhostButton label="Cancel" onPress={() => setCompletingAction(false)} />
          </>
        }
      >
        <View style={styles.sheetBody}>
          <SheetHeader
            title="Complete council action"
            subtitle={selectedAction?.title ?? ""}
            onClose={() => setCompletingAction(false)}
          />
          <Field
            label="Completion note"
            value={completionNote}
            onChangeText={setCompletionNote}
            multiline
            placeholder="What was done, and what evidence or outcome should council know?"
          />
        </View>
      </BottomSheet>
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

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bgBase },
  quarterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  quarterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    backgroundColor: palette.bgSurface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderSubtle,
  },
  quarterChipActive: { backgroundColor: palette.gold, borderColor: palette.gold },
  quarterChipText: { ...typography.caption, color: palette.textMuted },
  quarterChipTextActive: { color: palette.goldForeground, fontWeight: "700" },
  yearLabel: { ...typography.bodyStrong, color: palette.textPrimary },
  content: { paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { padding: spacing.md, gap: spacing.sm },
  cardTitle: { ...typography.bodyStrong, color: palette.textPrimary },
  statRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  stat: { minWidth: 90, gap: 2 },
  statValue: { ...typography.title3, color: palette.textPrimary },
  statLabel: {
    ...typography.caption,
    color: palette.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  monthRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xs },
  monthDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.borderSubtle },
  monthName: { ...typography.body, color: palette.textPrimary },
  monthMeta: { ...typography.footnote, color: palette.textMuted, marginTop: 1 },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  smallAction: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: 999,
    backgroundColor: palette.gold,
    justifyContent: "center",
  },
  smallActionText: { ...typography.footnote, color: palette.goldForeground, fontWeight: "700" },
  minutesText: { ...typography.body, color: palette.textPrimary, lineHeight: 22 },
  actionKicker: {
    ...typography.caption,
    color: palette.goldText,
    textTransform: "uppercase",
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  sheetBody: { gap: spacing.sm },
  inputLabel: {
    ...typography.caption,
    color: palette.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.7,
    marginTop: spacing.xs,
  },
  choiceRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  choiceChip: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: 999,
    backgroundColor: palette.bgSurface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderSubtle,
    justifyContent: "center",
  },
  choiceChipActive: { backgroundColor: palette.gold, borderColor: palette.gold },
  choiceChipText: { ...typography.footnote, color: palette.textMuted },
  choiceChipTextActive: { color: palette.goldForeground, fontWeight: "700" },
});
