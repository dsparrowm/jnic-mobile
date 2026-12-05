import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  api,
  ApiError,
  type TerritorialEscalationRecord,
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
type ActionKind = "resolve" | "escalate" | "close";

function terminal(status: TerritorialEscalationRecord["status"]): boolean {
  return status === "RESOLVED" || status === "CLOSED";
}

function statusLabel(status: TerritorialEscalationRecord["status"]): string {
  if (status === "OPEN") return "Needs attention";
  if (status === "ACKNOWLEDGED") return "Acknowledged";
  if (status === "ESCALATED") return "Escalated";
  if (status === "RESOLVED") return "Resolved";
  return "Closed";
}

function statusTone(status: TerritorialEscalationRecord["status"]): "warning" | "info" | "success" {
  if (status === "RESOLVED" || status === "CLOSED") return "success";
  if (status === "ACKNOWLEDGED") return "info";
  return "warning";
}

function kindLabel(kind: TerritorialEscalationRecord["kind"]): string {
  return kind === "PASTORAL_ISSUE" ? "Pastoral issue" : "Prayer/support request";
}

function scopeLabel(item: TerritorialEscalationRecord): string {
  if (item.currentScopeType === "HQ") return "HQ";
  if (item.currentScopeType === "REGION") return "Region";
  if (item.currentScopeType === "STATE") return "State";
  if (item.currentScopeType === "ZONE") return "Zone";
  if (item.currentScopeType === "DISTRICT") return "District";
  return "Branch";
}

export default function EscalationsScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<TerritorialEscalationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  const [selected, setSelected] = useState<TerritorialEscalationRecord | null>(null);
  const [action, setAction] = useState<ActionKind | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const allowed = canAccessEscalations(user);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.listEscalations();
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

  function applyUpdated(updated: TerritorialEscalationRecord) {
    setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    setSelected(updated);
  }

  async function acknowledge(item: TerritorialEscalationRecord) {
    setSaving(true);
    try {
      applyUpdated(await api.acknowledgeEscalation(item.id));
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
        action === "resolve"
          ? await api.resolveEscalation(selected.id, trimmed)
          : action === "escalate"
            ? await api.escalateEscalation(selected.id, trimmed || undefined)
            : await api.closeEscalation(selected.id, trimmed || undefined);
      applyUpdated(updated);
      setAction(null);
      setNote("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update this escalation.");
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
        title="Care queue"
        subtitle="Territorial issues, prayer and support"
        rightBadge={{ label: `${openCount} open`, tone: openCount ? "gold" : "ok" }}
      />
      {error ? <InlineNotice message={error} /> : null}
      {!allowed ? (
        <EmptyPanel
          icon="lock-closed-outline"
          title="No care queue access"
          body="Territorial escalation work is limited to pastors in the territorial chain."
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
              icon="heart-outline"
              title={filter === "closed" ? "No closed items" : "Nothing needs attention"}
              body={
                filter === "closed"
                  ? "Resolved and closed pastoral care items will appear here."
                  : "When weekly reports raise pastoral issues or prayer/support needs, they will appear here for action."
              }
            />
          }
          renderItem={({ item }) => (
            <SurfaceCard style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${kindLabel(item.kind)} for ${item.branch.name}`}
                onPress={() => setSelected(item)}
                style={styles.cardPress}
              >
                <View style={styles.rowTop}>
                  <Text style={styles.kicker}>{kindLabel(item.kind)}</Text>
                  <StatusPill label={statusLabel(item.status)} tone={statusTone(item.status)} />
                </View>
                <Text style={styles.cardTitle}>{item.branch.name}</Text>
                <Text numberOfLines={3} style={styles.bodyText}>
                  {item.content}
                </Text>
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>
                    {item.branch.zoneName ?? item.branch.stateName ?? "Branch"} · Owner: {scopeLabel(item)}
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
              {(selected.status === "OPEN" || selected.status === "ESCALATED") && (
                <PrimaryButton
                  label={saving ? "Working…" : "Acknowledge"}
                  loading={saving}
                  onPress={() => void acknowledge(selected)}
                />
              )}
              <PrimaryButton label="Resolve with note" onPress={() => openAction("resolve")} />
              {selected.currentScopeType !== "HQ" ? (
                <GhostButton label="Escalate upward" onPress={() => openAction("escalate")} />
              ) : null}
              <GhostButton label="Close without resolution" onPress={() => openAction("close")} />
            </>
          ) : null
        }
      >
        {selected ? (
          <View style={styles.detail}>
            <SheetHeader
              title={kindLabel(selected.kind)}
              subtitle={`${selected.branch.name} · ${scopeLabel(selected)} level`}
              onClose={() => setSelected(null)}
            />
            <StatusPill label={statusLabel(selected.status)} tone={statusTone(selected.status)} />
            <Text style={styles.detailLabel}>Request</Text>
            <Text style={styles.detailText}>{selected.content}</Text>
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
            {selected.resolutionNote ? (
              <>
                <Text style={styles.detailLabel}>Resolution</Text>
                <Text style={styles.detailText}>{selected.resolutionNote}</Text>
              </>
            ) : null}
            {selected.closureNote ? (
              <>
                <Text style={styles.detailLabel}>Closure note</Text>
                <Text style={styles.detailText}>{selected.closureNote}</Text>
              </>
            ) : null}
            {!selected.actionable && !terminal(selected.status) ? (
              <Text style={styles.helperText}>
                This item is currently owned by the {scopeLabel(selected).toLowerCase()} level. You can follow its progress here.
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
                    : action === "resolve"
                      ? "Save resolution"
                      : action === "escalate"
                        ? "Escalate upward"
                        : "Close item"
                }
                loading={saving}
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
                action === "resolve"
                  ? "Resolve escalation"
                  : action === "escalate"
                    ? "Escalate upward"
                    : "Close escalation"
              }
              subtitle={selected?.branch.name ?? ""}
              onClose={() => setAction(null)}
            />
            <Field
              label={
                action === "resolve"
                  ? "Resolution note"
                  : action === "escalate"
                    ? "Note for the next level (optional)"
                    : "Closure note (optional)"
              }
              value={note}
              onChangeText={setNote}
              multiline
              placeholder={
                action === "resolve"
                  ? "What action was taken? Required."
                  : "Add context the next pastor should understand…"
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
