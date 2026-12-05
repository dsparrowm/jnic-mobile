import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  api,
  ApiError,
  type ReportingFollowupRecord,
} from "@/src/lib/api";
import { canAccessEscalations } from "@/src/lib/auth";
import { useAuth } from "@/src/lib/session";
import { Field, GhostButton, PrimaryButton } from "@/src/components/ui";
import { BottomSheet } from "@/src/components/premium/bottom-sheet";
import { SheetHeader } from "@/src/components/premium/sheet-header";
import { StatusPill } from "@/src/components/premium/controls";
import { EmptyPanel, InlineNotice, ScreenSkeleton } from "@/src/components/premium/states";
import { SurfaceCard } from "@/src/components/premium/screen";
import { WeeklyStackBar } from "@/src/components/weekly/stack-bar";
import { layout, radius, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

type Filter = "open" | "closed" | "all";
type ActionKind = "escalate" | "close";

function terminal(status: ReportingFollowupRecord["status"]): boolean {
  return status === "CLOSED";
}

function statusLabel(status: ReportingFollowupRecord["status"]): string {
  if (status === "DUE") return "Due";
  if (status === "LATE") return "Late";
  if (status === "ACKNOWLEDGED") return "Being followed up";
  if (status === "ESCALATED") return "Escalated";
  return "Closed";
}

function statusTone(status: ReportingFollowupRecord["status"]): "warning" | "info" | "success" {
  if (status === "CLOSED") return "success";
  if (status === "ACKNOWLEDGED" || status === "DUE") return "info";
  return "warning";
}

function cycleLabel(cycleType: ReportingFollowupRecord["cycleType"]): string {
  return cycleType === "WEEKLY_B1" ? "Weekly B1 report" : "Monthly B4 filing";
}

function subjectScopeLabel(scopeType: string): string {
  if (scopeType === "HQ") return "HQ";
  if (scopeType === "REGION") return "Region";
  if (scopeType === "STATE") return "State";
  if (scopeType === "ZONE") return "Zone";
  if (scopeType === "DISTRICT") return "District";
  return "Branch";
}

function periodLabel(item: ReportingFollowupRecord): string {
  if (item.cycleType === "MONTHLY_B4") {
    const [year, month] = item.periodKey.split("-").map(Number);
    return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
  }
  return `Week ending ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(`${item.periodKey}T12:00:00Z`))}`;
}

function dateTimeLabel(value: string | null): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function ReportingFollowupsScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ReportingFollowupRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  const [selected, setSelected] = useState<ReportingFollowupRecord | null>(null);
  const [action, setAction] = useState<ActionKind | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const allowed = canAccessEscalations(user);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.listReportingFollowups();
      setItems(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load escalations.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function applyUpdated(updated: ReportingFollowupRecord) {
    setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    setSelected(updated);
  }

  async function acknowledge(item: ReportingFollowupRecord) {
    setSaving(true);
    try {
      applyUpdated(await api.acknowledgeReportingFollowup(item.id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not acknowledge.");
    } finally {
      setSaving(false);
    }
  }

  function openAction(kind: ActionKind) {
    setNote("");
    setAction(kind);
  }

  async function sendAction() {
    if (!selected || !action) return;
    setSaving(true);
    try {
      const trimmed = note.trim();
      const updated =
        action === "escalate"
          ? await api.escalateReportingFollowup(selected.id, trimmed || undefined)
          : await api.closeReportingFollowup(selected.id, trimmed);
      applyUpdated(updated);
      setAction(null);
      setNote("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update this follow-up.");
    } finally {
      setSaving(false);
    }
  }

  const visibleItems = items.filter((item) => {
    if (filter === "all") return true;
    if (filter === "closed") return terminal(item.status);
    return !terminal(item.status);
  });
  const openCount = items.filter((item) => !terminal(item.status)).length;

  return (
    <View style={styles.root}>
      <WeeklyStackBar
        title="Reporting follow-up"
        subtitle="Due, late and escalated filings"
        rightBadge={{ label: `${openCount} open`, tone: openCount ? "gold" : "ok" }}
      />
      {error ? <InlineNotice message={error} /> : null}
      {!allowed ? (
        <EmptyPanel
          icon="lock-closed-outline"
          title="No reporting follow-up access"
          body="Reporting follow-up is limited to pastors in the territorial chain."
        />
      ) : loading ? (
        <ScreenSkeleton rows={4} />
      ) : (
        <FlatList
          data={visibleItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: spacing.xxl + insets.bottom },
          ]}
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
          ListHeaderComponent={
            <View style={styles.filters}>
              {([
                ["open", "Open"],
                ["closed", "Closed"],
                ["all", "All"],
              ] as Array<[Filter, string]>).map(([id, label]) => (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  onPress={() => setFilter(id)}
                  style={[styles.filterPill, filter === id && styles.filterPillActive]}
                >
                  <Text style={[styles.filterText, filter === id && styles.filterTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          }
          ListEmptyComponent={
            <EmptyPanel
              icon="time-outline"
              title={filter === "closed" ? "No closed items" : "Nothing needs attention"}
              body={
                filter === "closed"
                  ? "Closed reporting follow-ups will appear here."
                  : "When a weekly or monthly filing becomes due or late, it will appear here for follow-up."
              }
            />
          }
          renderItem={({ item }) => (
            <SurfaceCard style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${cycleLabel(item.cycleType)} for ${item.subjectLabel}`}
                onPress={() => setSelected(item)}
                style={styles.cardPress}
              >
                <View style={styles.rowTop}>
                  <Text style={styles.kicker}>{cycleLabel(item.cycleType)}</Text>
                  <StatusPill label={statusLabel(item.status)} tone={statusTone(item.status)} />
                </View>
                <Text style={styles.cardTitle}>{item.subjectLabel}</Text>
                <Text numberOfLines={3} style={styles.bodyText}>
                  {periodLabel(item)} · due {dateTimeLabel(item.dueAt)}
                </Text>
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>
                    {subjectScopeLabel(item.subjectScopeType)} · Follow-up owner: {item.ownerLabel}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
                </View>
              </Pressable>
            </SurfaceCard>
          )}
        />
      )}

      <BottomSheet
        visible={!!selected}
        onClose={() => setSelected(null)}
        scrollable
        footer={
          selected?.actionable && !terminal(selected.status) ? (
            <>
              {selected.status !== "ACKNOWLEDGED" && (
                <PrimaryButton
                  label={saving ? "Working…" : "Acknowledge"}
                  loading={saving}
                  onPress={() => void acknowledge(selected)}
                />
              )}
              {selected.ownerScopeType !== "HQ" ? (
                <GhostButton label="Escalate upward" onPress={() => openAction("escalate")} />
              ) : null}
              <GhostButton label="Close follow-up" onPress={() => openAction("close")} />
            </>
          ) : null
        }
      >
        {selected ? (
          <View style={styles.detail}>
            <SheetHeader
              title={cycleLabel(selected.cycleType)}
              subtitle={`${selected.subjectLabel} · ${periodLabel(selected)}`}
              onClose={() => setSelected(null)}
            />
            <StatusPill label={statusLabel(selected.status)} tone={statusTone(selected.status)} />
            <Text style={styles.detailLabel}>Required filing</Text>
            <Text style={styles.detailText}>{`${cycleLabel(selected.cycleType)} for ${periodLabel(selected)}
${subjectScopeLabel(selected.subjectScopeType)}: ${selected.subjectLabel}`}</Text>
            {selected.acknowledgedByName ? (
              <>
                <Text style={styles.detailLabel}>Acknowledged</Text>
                <Text style={styles.detailText}>By {selected.acknowledgedByName}</Text>
              </>
            ) : null}
            {selected.escalatedByName ? (
              <>
                <Text style={styles.detailLabel}>Latest escalation</Text>
                <Text style={styles.detailText}>
                  By {selected.escalatedByName}
                  {selected.escalationNote ? `\n${selected.escalationNote}` : ""}
                </Text>
              </>
            ) : null}
            <Text style={styles.detailLabel}>Deadline</Text>
            <Text style={styles.detailText}>Due {dateTimeLabel(selected.dueAt)} · late after {dateTimeLabel(selected.lateAfter)}</Text>
            {selected.closureReason === "FILED" ? (
              <>
                <Text style={styles.detailLabel}>Closed</Text>
                <Text style={styles.detailText}>The report was filed and this follow-up closed automatically.</Text>
              </>
            ) : null}
            {selected.closureNote ? (
              <>
                <Text style={styles.detailLabel}>Closure note</Text>
                <Text style={styles.detailText}>Closed manually. {selected.closureNote}</Text>
              </>
            ) : null}
            {!selected.actionable && !terminal(selected.status) ? (
              <Text style={styles.helperText}>
                This item is currently owned by the {subjectScopeLabel(selected.ownerScopeType).toLowerCase()} level. You can follow its progress here.
              </Text>
            ) : null}
          </View>
        ) : null}
      </BottomSheet>

      <BottomSheet
        visible={!!action}
        onClose={() => setAction(null)}
        scrollable
        footer={
          action ? (
            <>
              <PrimaryButton
                label={
                  saving
                    ? "Saving…"
                    : action === "escalate"
                      ? "Escalate upward"
                      : "Close item"
                }
                loading={saving}
                disabled={action === "close" && !note.trim()}
                onPress={() => void sendAction()}
              />
              <GhostButton label="Cancel" onPress={() => setAction(null)} />
            </>
          ) : null
        }
      >
        {action ? (
          <View style={styles.detail}>
            <SheetHeader
              title={
                action === "escalate" ? "Escalate upward" : "Close follow-up"
              }
              subtitle={selected?.subjectLabel ?? ""}
              onClose={() => setAction(null)}
            />
            <Field
              label={
                action === "escalate"
                  ? "Note for the next level (optional)"
                  : "Closure note (required)"
              }
              value={note}
              onChangeText={setNote}
              multiline
              placeholder={
                action === "escalate"
                  ? "Add context the next pastor should understand…"
                  : "Why is this being closed without a filing?"
              }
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
  },
  list: {
    paddingHorizontal: layout.screenPad,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  filters: {
    flexDirection: "row",
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  filterPill: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: palette.bgSurface,
    justifyContent: "center",
  },
  filterPillActive: {
    backgroundColor: palette.gold,
  },
  filterText: {
    ...typography.footnote,
    color: palette.textMuted,
    fontWeight: "600",
  },
  filterTextActive: {
    color: palette.goldForeground,
  },
  card: {
    padding: 0,
  },
  cardPress: {
    padding: spacing.md,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  kicker: {
    ...typography.caption,
    color: palette.goldText,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  cardTitle: {
    ...typography.title3,
    color: palette.textPrimary,
    marginTop: spacing.xs,
  },
  bodyText: {
    ...typography.body,
    color: palette.textPrimary,
    lineHeight: 21,
    marginTop: spacing.xs,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  metaText: {
    ...typography.footnote,
    color: palette.textMuted,
  },
  detail: {
    gap: spacing.sm,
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
  helperText: {
    ...typography.footnote,
    color: palette.textMuted,
    lineHeight: 19,
    marginTop: spacing.sm,
  },
});
