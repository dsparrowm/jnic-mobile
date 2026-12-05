import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "@/src/components/ui";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  api,
  ApiError,
  type DirectorateRecord,
  type OrgBranch,
  type OrgState,
  type OrgTreeResponse,
} from "@/src/lib/api";
import {
  Chip,
  ChipRow,
  EmptyState,
  PrimaryButton,
} from "@/src/components/ui";
import { StatusPill } from "@/src/components/premium/controls";
import { plural } from "@/src/lib/format";
import { showAppAlert } from "@/src/components/premium/app-alert";
import { PremiumHeader } from "@/src/components/premium/screen";
import { InlineNotice, ScreenSkeleton } from "@/src/components/premium/states";
import { BottomSheet } from "@/src/components/premium/bottom-sheet";
import {
  CreateUnitSheet,
  type CreateKind,
} from "@/src/components/org/create-unit-sheet";
import { SheetHeader } from "@/src/components/premium/sheet-header";
import { FieldExtendedFab } from "@/src/components/field-clarity";
import { isAdmin } from "@/src/lib/auth";
import { useAuth } from "@/src/lib/session";
import {
  layout,
  radius,
  spacing,
  typography,
  type ThemeColors,
} from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

type IonIconName = React.ComponentProps<typeof Ionicons>["name"];

const CREATE_OPTIONS: {
  kind: Exclude<CreateKind, null>;
  title: string;
  body: string;
  icon: IonIconName;
}[] = [
  {
    kind: "region",
    title: "Region",
    body: "A top-level grouping used for national oversight.",
    icon: "globe-outline",
  },
  {
    kind: "state",
    title: "State",
    body: "A state territory that can later be assigned to a region.",
    icon: "flag-outline",
  },
  {
    kind: "zone",
    title: "Zone",
    body: "A group of branches inside one state.",
    icon: "map-outline",
  },
  {
    kind: "district",
    title: "District",
    body: "A smaller group of branches inside one zone.",
    icon: "grid-outline",
  },
  {
    kind: "branch",
    title: "Branch",
    body: "A local church inside a state, with optional zone and district placement.",
    icon: "location-outline",
  },
];

function BranchRow({ branch, label }: { branch: OrgBranch; label?: string }) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.branchRow}>
      <Ionicons name="location-outline" size={15} color={palette.goldText} />
      <Text style={styles.branchName}>{branch.name}</Text>
      {label ? <Text style={styles.count}>{label}</Text> : null}
    </View>
  );
}

export default function OrgScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const router = useRouter();
  const { user } = useAuth();
  const canManageOrg = isAdmin(user);
  const [tree, setTree] = useState<OrgTreeResponse>({
    regions: [],
    unassignedStates: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<"territory" | "directorates">(
    params.view === "directorates" || !canManageOrg ? "directorates" : "territory",
  );
  const [directorates, setDirectorates] = useState<DirectorateRecord[]>([]);
  const [dirLoaded, setDirLoaded] = useState(false);

  const [createKind, setCreateKind] = useState<CreateKind>(null);
  const [createChooserOpen, setCreateChooserOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [moveState, setMoveState] = useState<OrgState | null>(null);
  const [moveRegionId, setMoveRegionId] = useState("");

  const allStates = useMemo(
    () => [...tree.unassignedStates, ...tree.regions.flatMap((r) => r.states)],
    [tree],
  );

  function currentRegionOf(stateId: string) {
    return (
      tree.regions.find((r) => r.states.some((s) => s.id === stateId))?.id ?? ""
    );
  }

  async function saveStateMove() {
    if (!moveState) return;
    setBusy(true);
    setFormError(null);
    try {
      await api.updateState(moveState.id, {
        regionId: moveRegionId || null,
      });
      setMoveState(null);
      await load();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Could not move state",
      );
    } finally {
      setBusy(false);
    }
  }

  const load = useCallback(async () => {
    setError(null);
    try {
      if (canManageOrg) {
        const data = await api.getOrgTree();
        setTree(data);
      }
      try {
        setDirectorates(await api.listDirectorates());
        setDirLoaded(true);
      } catch {
        setDirLoaded(false);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load org tree");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [canManageOrg]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!canManageOrg && view === "territory") setView("directorates");
  }, [canManageOrg, view]);

  function toggle(id: string) {
    setExpanded((e) => ({ ...e, [id]: !e[id] }));
  }

  function openCreate(kind: CreateKind) {
    setFormError(null);
    setCreateKind(kind);
  }

  function renderBranches(branches: OrgBranch[]) {
    return branches.map((branch) => <BranchRow key={branch.id} branch={branch} />);
  }

  function renderState(state: OrgState) {
    const open = expanded[state.id] ?? false;
    const branchCount =
      state.zones.reduce(
        (n, z) => n + z.branches.length + z.districts.reduce((m, d) => m + d.branches.length, 0),
        0,
      ) + (state.branches ?? []).length;
    return (
      <View key={state.id} style={styles.node}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => toggle(state.id)}
          style={styles.nodeHeader}
        >
          <View style={styles.nodeLabel}>
            <Ionicons
              name={open ? "chevron-down" : "chevron-forward"}
              size={17}
              color={palette.textMuted}
            />
            <Text style={styles.stateName}>{state.name}</Text>
          </View>
          <Text style={styles.count}>
            {plural(state.zones.length, "zone")} · {plural(branchCount, "branch")}
          </Text>
          {canManageOrg ? (
            <Pressable
              accessibilityLabel={`Move ${state.name} to a region`}
              onPress={() => {
                setMoveState(state);
                setMoveRegionId(currentRegionOf(state.id));
              }}
              hitSlop={8}
              style={styles.moveAction}
            >
              <Ionicons
                name="swap-horizontal-outline"
                size={14}
                color={palette.goldText}
              />
              <Text style={styles.moveActionText}>Move</Text>
            </Pressable>
          ) : null}
        </Pressable>
        {open ? (
          <>
            {state.zones.map((zone) => {
              const zoneOpen = expanded[zone.id] ?? false;
              const zoneBranchCount =
                zone.districts.reduce((n, d) => n + d.branches.length, 0) +
                zone.branches.length;
              return (
                <View key={zone.id} style={styles.zoneBlock}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: zoneOpen }}
                    onPress={() => toggle(zone.id)}
                    style={styles.nodeHeader}
                  >
                    <View style={styles.nodeLabel}>
                      <Ionicons
                        name={zoneOpen ? "chevron-down" : "chevron-forward"}
                        size={15}
                        color={palette.textPrimary}
                      />
                      <Text style={styles.zoneName}>{zone.name}</Text>
                    </View>
                    <Text style={styles.count}>
                      {zone.districts.length > 0
                        ? `${plural(zone.districts.length, "district")} · `
                        : ""}
                      {plural(zoneBranchCount, "branch")}
                    </Text>
                  </Pressable>
                  {zoneOpen ? (
                    <>
                      {zone.districts.map((district) => {
                        const districtOpen = expanded[district.id] ?? false;
                        return (
                          <View key={district.id} style={styles.districtBlock}>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityState={{ expanded: districtOpen }}
                              onPress={() => toggle(district.id)}
                              style={styles.nodeHeader}
                            >
                              <View style={styles.nodeLabel}>
                                <Ionicons
                                  name={
                                    districtOpen
                                      ? "chevron-down"
                                      : "chevron-forward"
                                  }
                                  size={14}
                                  color={palette.textMuted}
                                />
                                <Text style={styles.districtName}>
                                  {district.name}
                                </Text>
                              </View>
                              <Text style={styles.count}>
                                {plural(district.branches.length, "branch")}
                              </Text>
                            </Pressable>
                            {districtOpen
                              ? renderBranches(district.branches)
                              : null}
                          </View>
                        );
                      })}
                      {zone.branches.map((branch) => (
                        <BranchRow
                          key={branch.id}
                          branch={branch}
                          label="No district"
                        />
                      ))}
                    </>
                  ) : null}
                </View>
              );
            })}
            {(state.branches ?? []).map((branch) => (
              <BranchRow key={branch.id} branch={branch} label="No zone" />
            ))}
          </>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <PremiumHeader
        title="Organization registry"
        subtitle={
          canManageOrg
            ? "Maintain the official territory and directorate records"
            : "Directorate structure and seats"
        }
        icon="business"
        right={
          <StatusPill
            label={
              view === "territory"
                ? plural(allStates.length, "state")
                : plural(directorates.length, "directorate")
            }
            tone="info"
          />
        }
      />

      <View style={styles.segment}>
        {canManageOrg ? (
          <Pressable
            style={[styles.segmentBtn, view === "territory" && styles.segmentBtnActive]}
            onPress={() => setView("territory")}
          >
            <Text
              style={[
                styles.segmentText,
                view === "territory" && styles.segmentTextActive,
              ]}
            >
              Territory tree
            </Text>
          </Pressable>
        ) : null}
        <Pressable
          style={[
            styles.segmentBtn,
            view === "directorates" && styles.segmentBtnActive,
          ]}
          onPress={() => setView("directorates")}
        >
          <Text
            style={[
              styles.segmentText,
              view === "directorates" && styles.segmentTextActive,
            ]}
          >
            Directorates
          </Text>
        </Pressable>
      </View>

      {view === "territory" ? (
        <View style={styles.guideBlock}>
          <Text style={styles.sectionLabel}>Territory hierarchy</Text>
          <Text style={styles.guideText}>
            Region → State → Zone → District → Branch. Tap a row to expand it.
          </Text>
        </View>
      ) : (
        <View style={styles.guideBlock}>
          <Text style={styles.sectionLabel}>Directorate roster</Text>
          <Text style={styles.guideText}>
            Open a directorate to review its leadership, desks, and branch units.
          </Text>
        </View>
      )}

      {error ? <InlineNotice message={error} /> : null}

      {loading ? (
        <ScreenSkeleton rows={5} />
      ) : view === "directorates" ? (
        <KeyboardAwareScrollView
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
          contentContainerStyle={{ paddingBottom: spacing.xl }}
        >
          {!dirLoaded || directorates.length === 0 ? (
            <EmptyState
              title="No directorates yet"
              body="The ten directorates are created by the server seed. Redeploy the API to populate them."
            />
          ) : null}
          {directorates.map((d) => (
            <Pressable
              key={d.id}
              style={styles.dirCard}
              onPress={() =>
                router.push(`/directorates/${d.id}` as never)
              }
            >
              <View style={styles.dirCardHead}>
                <Ionicons
                  name="layers-outline"
                  size={16}
                  color={palette.goldText}
                />
                <Text style={styles.dirCardName}>{d.name}</Text>
                {!d.leadership.director ? (
                  <View style={styles.dirVacantPill}>
                    <Text style={styles.dirVacantText}>Vacant</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.dirCardMeta} numberOfLines={1}>
                {d.leadership.director
                  ? `Director: ${d.leadership.director.name}`
                  : "No director seated"}
              </Text>
              <Text style={styles.dirCardMeta}>
                {plural(d.deskCount, "desk")} · {plural(d.unitTypeCount, "unit type")} ·{" "}
                {plural(d.memberCount, "member")}
              </Text>
              <View style={styles.dirCardFooter}>
                <Text style={styles.dirCardLink}>Open roster</Text>
                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color={palette.goldText}
                />
              </View>
            </Pressable>
          ))}
        </KeyboardAwareScrollView>
      ) : (
        <KeyboardAwareScrollView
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
          contentContainerStyle={{ paddingBottom: 112 }}
        >
          {allStates.length === 0 && tree.regions.length === 0 ? (
            <EmptyState
              title="No hierarchy yet"
              body="Start with a state, then add zones, districts, and branches as the territory grows."
            />
          ) : null}
          {tree.regions.map((region) => {
            const regionOpen = expanded[region.id] ?? true;
            return (
              <View key={region.id} style={{ marginBottom: spacing.xs }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: regionOpen }}
                  onPress={() => toggle(region.id)}
                  style={styles.regionHeader}
                >
                  <Ionicons name="globe-outline" size={16} color={palette.goldText} />
                  <Text style={styles.regionName}>{region.name}</Text>
                  <Text style={styles.count}>{plural(region.states.length, "state")}</Text>
                  <Ionicons
                    name={regionOpen ? "chevron-up" : "chevron-down"}
                    size={15}
                    color={palette.textMuted}
                  />
                </Pressable>
                {regionOpen ? region.states.map(renderState) : null}
              </View>
            );
          })}
          {tree.unassignedStates.length > 0 ? (
            <View style={styles.unassignedBlock}>
              <Text style={styles.sectionLabel}>Unassigned states</Text>
              <Text style={styles.guideText}>
                Move each state into a region when its oversight is confirmed.
              </Text>
              {tree.unassignedStates.map(renderState)}
            </View>
          ) : null}
        </KeyboardAwareScrollView>
      )}

      {canManageOrg && view === "territory" && !loading ? (
        <FieldExtendedFab
          label="Add unit"
          onPress={() => setCreateChooserOpen(true)}
        />
      ) : null}

      <BottomSheet
        visible={createChooserOpen}
        onClose={() => setCreateChooserOpen(false)}
        scrollable
      >
        <SheetHeader
          title="Add territory unit"
          subtitle="Choose the level you want to add to the official registry"
          onClose={() => setCreateChooserOpen(false)}
        />
        {CREATE_OPTIONS.map((option) => (
          <Pressable
            key={option.kind}
            accessibilityRole="button"
            onPress={() => {
              setCreateChooserOpen(false);
              openCreate(option.kind);
            }}
            style={({ pressed }) => [
              styles.createOption,
              pressed && styles.createOptionPressed,
            ]}
          >
            <View style={styles.createOptionIcon}>
              <Ionicons name={option.icon} size={18} color={palette.goldText} />
            </View>
            <View style={styles.createOptionBody}>
              <Text style={styles.createOptionTitle}>{option.title}</Text>
              <Text style={styles.createOptionText}>{option.body}</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={palette.textMuted}
            />
          </Pressable>
        ))}
      </BottomSheet>

      <BottomSheet
        visible={moveState !== null}
        onClose={() => (busy ? null : setMoveState(null))}
      >
        <SheetHeader
          title={moveState ? `Move ${moveState.name}` : "Move state"}
          subtitle="Pick the region this state belongs to"
          onClose={() => (busy ? null : setMoveState(null))}
          closeDisabled={busy}
        />
        <ChipRow wrap>
          <Chip
            label="No region"
            active={!moveRegionId}
            onPress={() => setMoveRegionId("")}
          />
          {tree.regions.map((r) => (
            <Chip
              key={r.id}
              label={r.name}
              active={moveRegionId === r.id}
              onPress={() => setMoveRegionId(r.id)}
            />
          ))}
        </ChipRow>
        {formError ? <InlineNotice message={formError} /> : null}
        <PrimaryButton
          label="Save"
          loading={busy}
          onPress={() => void saveStateMove()}
        />
      </BottomSheet>

      {canManageOrg ? (
        <CreateUnitSheet
          kind={createKind}
          regions={tree.regions}
          allStates={allStates}
          onClose={() => setCreateKind(null)}
          onCreated={load}
        />
      ) : null}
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
  segment: {
    flexDirection: "row",
    backgroundColor: palette.bgSurface,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 3,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 8,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentBtnActive: {
    backgroundColor: palette.gold,
  },
  segmentText: {
    ...typography.footnote,
    fontWeight: "600",
    color: palette.textMuted,
  },
  segmentTextActive: {
    color: palette.goldForeground,
  },
  guideBlock: {
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    ...typography.caption,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: palette.goldText,
  },
  guideText: {
    ...typography.footnote,
    color: palette.textMuted,
    marginTop: 3,
    lineHeight: 19,
  },
  dirCard: {
    backgroundColor: palette.bgSurface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  dirCardHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  dirCardName: {
    ...typography.body,
    fontWeight: "700",
    color: palette.textPrimary,
    flex: 1,
  },
  dirCardMeta: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: 2,
  },
  dirCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 2,
    marginTop: spacing.xs,
  },
  dirCardLink: {
    ...typography.caption,
    fontWeight: "700",
    color: palette.goldText,
  },
  dirVacantPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: palette.warningSoft,
  },
  dirVacantText: {
    ...typography.caption,
    fontWeight: "700",
    color: palette.warning,
  },
  createOption: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
  },
  createOptionPressed: {
    opacity: 0.72,
  },
  createOptionIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.goldSoft,
  },
  createOptionBody: {
    flex: 1,
    minWidth: 0,
  },
  createOptionTitle: {
    ...typography.bodyStrong,
    color: palette.textPrimary,
  },
  createOptionText: {
    ...typography.footnote,
    color: palette.textMuted,
    marginTop: 2,
    lineHeight: 18,
  },
  moveAction: {
    minWidth: 56,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingHorizontal: spacing.xs,
  },
  moveActionText: {
    ...typography.caption,
    fontWeight: "700",
    color: palette.goldText,
  },
  unassignedBlock: {
    marginTop: spacing.sm,
  },
  node: {
    backgroundColor: palette.bgSurface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  nodeHeader: {
    minHeight: 48,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  nodeLabel: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  regionHeader: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  regionName: {
    ...typography.footnote,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: palette.goldText,
    flex: 1,
  },
  stateName: {
    ...typography.bodyStrong,
    color: palette.textPrimary,
  },
  zoneBlock: { marginTop: spacing.sm, paddingLeft: spacing.xs },
  zoneName: {
    ...typography.callout,
    fontWeight: "600",
    color: palette.textPrimary,
  },
  districtBlock: { marginTop: spacing.xs, paddingLeft: spacing.md },
  districtName: {
    ...typography.footnote,
    fontWeight: "600",
    color: palette.textMuted,
  },
  branchRow: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginLeft: spacing.lg,
  },
  branchName: {
    ...typography.footnote,
    color: palette.textMuted,
  },
  count: {
    ...typography.caption,
    color: palette.textMuted,
  },
});
