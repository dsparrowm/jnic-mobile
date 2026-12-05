import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  ONBOARDABLE_ROLES,
  Role,
  UserStatus,
  validateOrgAssignmentStructure,
} from "@repo/types";
import {
  api,
  ApiError,
  type DirectorateRecord,
  type DirectorateDesk,
  type OrgRegion,
  type OrgState,
  type OrgTreeResponse,
  type PastorRecord,
  type PastorListSummary,
  type ServiceUnitRecord,
} from "@/src/lib/api";
import {
  Avatar,
  Chip,
  ChipRow,
  EmptyState,
  Field,
  GhostButton,
  PrimaryButton,
} from "@/src/components/ui";
import { SearchField, StatusPill } from "@/src/components/premium/controls";
import {
  OrgCascadeFields,
  type OrgForm,
} from "@/src/components/pastors/org-cascade-fields";
import { PremiumHeader } from "@/src/components/premium/screen";
import { InlineNotice, ScreenSkeleton } from "@/src/components/premium/states";
import { BottomSheet } from "@/src/components/premium/bottom-sheet";
import { SheetHeader } from "@/src/components/premium/sheet-header";
import { showAppAlert } from "@/src/components/premium/app-alert";
import { humanizeStatus } from "@/src/lib/format";
import { useAuth } from "@/src/lib/session";
import { canAccessPeople } from "@/src/lib/auth";
import { router, useLocalSearchParams } from "expo-router";
import {
  layout,
  radius,
  spacing,
  typography,
  type ThemeColors,
} from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


function formatRole(role: string) {
  return role
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatOffice(office: string) {
  return office
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusTone(status: string): "success" | "warning" | "neutral" {
  switch (status) {
    case UserStatus.ACTIVE:
      return "success";
    case UserStatus.PENDING:
      return "warning";
    default:
      return "neutral";
  }
}


const INITIAL_ONBOARD = {
  name: "",
  email: "",
  phone: "",
  role: null as Role | null,
  actingRole: null as Role | null,
  regionId: "",
  stateId: "",
  zoneId: "",
  districtId: "",
  branchId: "",
  hasDirectorateSeat: false,
  directorateId: "",
  deskId: "",
  office: "MEMBER",
  serviceUnitId: "",
};

function validateActingSeatSelection(form: OrgForm): string | null {
  if (form.actingRole === Role.REGIONAL_PASTOR && !form.regionId) {
    return "Select the acting region or choose None";
  }
  if (form.actingRole === Role.STATE_PASTOR && !form.stateId) {
    return "Select the acting state or choose None";
  }
  if (form.actingRole === Role.ZONAL_PASTOR && !form.zoneId) {
    return "Select the acting zone or choose None";
  }
  if (form.actingRole === Role.DISTRICT_PASTOR && !form.districtId) {
    return "Select the acting district or choose None";
  }
  return null;
}

function inferActingRole(pastor: PastorRecord): Role | null {
  if (pastor.role === Role.RESIDENT_PASTOR) {
    if (pastor.region) return Role.REGIONAL_PASTOR;
    if (pastor.state) return Role.STATE_PASTOR;
    if (pastor.zone) return Role.ZONAL_PASTOR;
    if (pastor.district) return Role.DISTRICT_PASTOR;
  }
  if (pastor.role === Role.REGIONAL_PASTOR) {
    if (pastor.state) return Role.STATE_PASTOR;
    if (pastor.zone) return Role.ZONAL_PASTOR;
    if (pastor.district) return Role.DISTRICT_PASTOR;
  }
  if (pastor.role === Role.STATE_PASTOR) {
    if (pastor.zone) return Role.ZONAL_PASTOR;
    if (pastor.district) return Role.DISTRICT_PASTOR;
  }
  if (pastor.role === Role.ZONAL_PASTOR && pastor.district) {
    return Role.DISTRICT_PASTOR;
  }
  return null;
}

const DIRECTORATE_OFFICES = [
  { value: "MEMBER", label: "Member" },
  { value: "DESK_HEAD", label: "Desk Head" },
  { value: "DEPUTY_DESK_HEAD", label: "Deputy Desk Head" },
  { value: "SECRETARY", label: "Secretary" },
  { value: "DIRECTOR", label: "Director" },
  { value: "DEPUTY_DIRECTOR", label: "Deputy Director" },
];

const STATUS_OPTIONS = [
  { label: "All statuses", value: undefined },
  { label: "Active", value: UserStatus.ACTIVE },
  { label: "Pending", value: UserStatus.PENDING },
  { label: "Deactivated", value: UserStatus.DEACTIVATED },
];

const ROLE_OPTIONS = [
  { label: "All roles", value: undefined },
  { label: "Senior", value: Role.SENIOR_PASTOR },
  { label: "Resident", value: Role.RESIDENT_PASTOR },
  { label: "Regional", value: Role.REGIONAL_PASTOR },
  { label: "State", value: Role.STATE_PASTOR },
  { label: "Zonal", value: Role.ZONAL_PASTOR },
  { label: "District", value: Role.DISTRICT_PASTOR },
  { label: "Branch", value: Role.BRANCH_PASTOR },
  { label: "Member", value: Role.MEMBER },
];


export default function PastorsScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const params = useLocalSearchParams<{ onboard?: string }>();
  const canManage = canAccessPeople(user);
  const [items, setItems] = useState<PastorRecord[]>([]);
  const [summary, setSummary] = useState<PastorListSummary | null>(null);
  const [orgTree, setOrgTree] = useState<OrgTreeResponse>({ regions: [], unassignedStates: [] });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [roleFilter, setRoleFilter] = useState<Role | undefined>();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [onboardOpen, setOnboardOpen] = useState(params.onboard === "1");

  // Deep link "/pastors?onboard=1" opens the onboard sheet — also re-fires
  // when the screen stays mounted and the user taps the row again.
  useEffect(() => {
    if (params.onboard === "1") setOnboardOpen(true);
  }, [params.onboard]);
  const [onboardForm, setOnboardForm] = useState(INITIAL_ONBOARD);
  const [onboardBusy, setOnboardBusy] = useState(false);
  const [onboardError, setOnboardError] = useState<string | null>(null);
  const [directorates, setDirectorates] = useState<DirectorateRecord[] | null>(
    null,
  );
  const [directorateDesks, setDirectorateDesks] = useState<DirectorateDesk[]>(
    [],
  );
  const [serviceUnits, setServiceUnits] = useState<ServiceUnitRecord[]>([]);

  const [reassignPastor, setReassignPastor] = useState<PastorRecord | null>(
    null,
  );
  const [reassignForm, setReassignForm] = useState<OrgForm>({
    role: Role.BRANCH_PASTOR,
    actingRole: null,
    regionId: "",
    stateId: "",
    zoneId: "",
    districtId: "",
    branchId: "",
  });
  const [reassignInitial, setReassignInitial] = useState<OrgForm | null>(null);
  const [reassignBusy, setReassignBusy] = useState(false);
  const [reassignError, setReassignError] = useState<string | null>(null);
  const [reassignNote, setReassignNote] = useState("");

  const [actionPastor, setActionPastor] = useState<PastorRecord | null>(null);

  const allOrgStates = useMemo(
    () => [
      ...orgTree.unassignedStates,
      ...orgTree.regions.flatMap((r) => r.states),
    ],
    [orgTree],
  );

  const PER_PAGE = 50;
  const load = useCallback(
    async (targetPage = 1, append = false) => {
      if (!append) setError(null);
      try {
        const [pastors, tree] = await Promise.all([
          api.listPastors({
            search: search.trim() || undefined,
            status: statusFilter,
            role: roleFilter,
            page: targetPage,
            perPage: PER_PAGE,
          }),
          append ? Promise.resolve(null) : api.getOrgTree(),
        ]);
        setItems((prev) =>
          append ? [...prev, ...pastors.items] : pastors.items,
        );
        setSummary(pastors.summary);
        setTotal(pastors.total);
        setPage(targetPage);
        if (tree) setOrgTree(tree);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "Failed to load pastors",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [search, statusFilter, roleFilter],
  );

  function loadMore() {
    if (loading || loadingMore || refreshing) return;
    if (items.length >= total) return;
    setLoadingMore(true);
    void load(page + 1, true);
  }

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      void load();
    }, 250);
    return () => clearTimeout(t);
  }, [load]);

  // Lazy-load directorate + unit options only while the invite sheet is open.
  useEffect(() => {
    if (!onboardOpen || directorates !== null) return;
    api
      .listDirectorates()
      .then(setDirectorates)
      .catch(() => setDirectorates([]));
    api
      .listAllServiceUnits()
      .then(setServiceUnits)
      .catch(() => setServiceUnits([]));
  }, [onboardOpen, directorates]);

  useEffect(() => {
    if (!onboardForm.directorateId) {
      setDirectorateDesks([]);
      return;
    }
    api
      .getDirectorate(onboardForm.directorateId)
      .then((d) => setDirectorateDesks(d.desks))
      .catch(() => setDirectorateDesks([]));
  }, [onboardForm.directorateId]);

  async function submitOnboard() {
    setOnboardError(null);
    if (!onboardForm.role) {
      setOnboardError("Select the person's authority role");
      return;
    }
    const role = onboardForm.role;
    const structuralError = validateOrgAssignmentStructure(role, {
      regionId: onboardForm.regionId || null,
      stateId: onboardForm.stateId || null,
      zoneId: onboardForm.zoneId || null,
      districtId: onboardForm.districtId || null,
      branchId: onboardForm.branchId || null,
    });
    if (structuralError) {
      setOnboardError(structuralError);
      return;
    }
    const actingSeatError = validateActingSeatSelection(onboardForm);
    if (actingSeatError) {
      setOnboardError(actingSeatError);
      return;
    }
    const deskNeeded =
      onboardForm.office === "DESK_HEAD" ||
      onboardForm.office === "DEPUTY_DESK_HEAD";
    if (onboardForm.hasDirectorateSeat && !onboardForm.directorateId) {
      setOnboardError("Select a directorate or choose No directorate");
      return;
    }
    if (onboardForm.directorateId && deskNeeded && !onboardForm.deskId) {
      setOnboardError("Select the desk this person leads");
      return;
    }
    setOnboardBusy(true);
    try {
      await api.createOnboardingUser({
        name: onboardForm.name.trim(),
        email: onboardForm.email.trim().toLowerCase(),
        phone: onboardForm.phone.trim() || undefined,
        role,
        regionId: onboardForm.regionId || undefined,
        stateId: onboardForm.stateId || undefined,
        zoneId: onboardForm.zoneId || undefined,
        districtId: onboardForm.districtId || undefined,
        branchId: onboardForm.branchId || undefined,
        ...(onboardForm.hasDirectorateSeat && onboardForm.directorateId
          ? {
              directorateId: onboardForm.directorateId,
              deskId: deskNeeded ? onboardForm.deskId || undefined : undefined,
              office: onboardForm.office,
              serviceUnitId: onboardForm.serviceUnitId || undefined,
            }
          : {}),
      });
      setOnboardOpen(false);
      setOnboardForm(INITIAL_ONBOARD);
      await load();
      void showAppAlert("Invite sent", "Onboarding email queued for the person.");
    } catch (err) {
      setOnboardError(err instanceof ApiError ? err.message : "Onboard failed");
    } finally {
      setOnboardBusy(false);
    }
  }

  async function submitReassign() {
    if (!reassignPastor) return;
    setReassignError(null);
    if (!reassignForm.role) {
      setReassignError("Select the person's authority role");
      return;
    }
    const role = reassignForm.role;
    const structuralError = validateOrgAssignmentStructure(role, {
      regionId: reassignForm.regionId || null,
      stateId: reassignForm.stateId || null,
      zoneId: reassignForm.zoneId || null,
      districtId: reassignForm.districtId || null,
      branchId: reassignForm.branchId || null,
    });
    if (structuralError) {
      setReassignError(structuralError);
      return;
    }
    const actingSeatError = validateActingSeatSelection(reassignForm);
    if (actingSeatError) {
      setReassignError(actingSeatError);
      return;
    }
    setReassignBusy(true);
    try {
      const explicitRegionSeat =
        role === Role.REGIONAL_PASTOR ||
        (role === Role.RESIDENT_PASTOR &&
          reassignForm.actingRole === Role.REGIONAL_PASTOR);
      await api.reassignUser(reassignPastor.id, {
        role,
        regionId: explicitRegionSeat ? reassignForm.regionId || null : null,
        stateId: reassignForm.stateId || null,
        zoneId: reassignForm.zoneId || null,
        districtId: reassignForm.districtId || null,
        branchId: reassignForm.branchId || null,
        note: reassignNote.trim() || undefined,
      });
      setReassignPastor(null);
      setReassignInitial(null);
      await load();
    } catch (err) {
      setReassignError(
        err instanceof ApiError ? err.message : "Reassign failed",
      );
    } finally {
      setReassignBusy(false);
    }
  }

  function requestCloseOnboard() {
    if (onboardBusy) return;
    const dirty =
      JSON.stringify(onboardForm) !== JSON.stringify(INITIAL_ONBOARD);
    if (!dirty) {
      setOnboardOpen(false);
      return;
    }
    void (async () => {
      const discard = await showAppAlert(
        "Discard invite?",
        "The information you entered will be lost.",
        { confirmLabel: "Discard", cancelLabel: "Keep editing", destructive: true },
      );
      if (discard) {
        setOnboardOpen(false);
        setOnboardForm(INITIAL_ONBOARD);
        setOnboardError(null);
      }
    })();
  }

  function requestCloseReassign() {
    if (reassignBusy) return;
    const dirty =
      reassignInitial !== null &&
      JSON.stringify(reassignForm) !== JSON.stringify(reassignInitial);
    if (!dirty) {
      setReassignPastor(null);
      return;
    }
    void (async () => {
      const discard = await showAppAlert(
        "Discard changes?",
        "This person’s assignment will not be updated.",
        { confirmLabel: "Discard", cancelLabel: "Keep editing", destructive: true },
      );
      if (discard) setReassignPastor(null);
    })();
  }

  function openActions(pastor: PastorRecord) {
    setActionPastor(pastor);
  }

  function resendInvite(pastor: PastorRecord) {
    setActionPastor(null);
    void (async () => {
      try {
        await api.resendOnboarding(pastor.id);
        await load();
      } catch (err) {
        void showAppAlert(
          "Error",
          err instanceof ApiError ? err.message : "Resend failed",
        );
      }
    })();
  }

  function openReassign(pastor: PastorRecord) {
    setActionPastor(null);
    const next = {
      role: pastor.role,
      actingRole: inferActingRole(pastor),
      regionId: pastor.region?.id ?? "",
      stateId: pastor.state?.id ?? "",
      zoneId: pastor.zone?.id ?? "",
      districtId: pastor.district?.id ?? "",
      branchId: pastor.branch?.id ?? "",
    };
    setReassignForm(next);
    setReassignInitial(next);
    setReassignNote("");
    setReassignError(null);
    setReassignPastor(pastor);
  }

  function confirmDeactivate(pastor: PastorRecord) {
    setActionPastor(null);
    void (async () => {
      const ok = await showAppAlert(
        "Deactivate account?",
        `${pastor.name} will lose access immediately.`,
        { confirmLabel: "Deactivate", cancelLabel: "Cancel", destructive: true },
      );
      if (!ok) return;
      try {
        await api.deactivateUser(pastor.id);
        await load();
      } catch (err) {
        void showAppAlert(
          "Error",
          err instanceof ApiError ? err.message : "Deactivate failed",
        );
      }
    })();
  }

  const activeFilterCount = Number(Boolean(statusFilter)) + Number(Boolean(roleFilter));
  const activeFilterLabels = [
    statusFilter ? humanizeStatus(statusFilter) : null,
    roleFilter ? formatRole(roleFilter) : null,
  ].filter(Boolean).join(" · ");

  return (
    <View style={styles.root}>
      <PremiumHeader
        title="People"
        icon="people"
        subtitle={
          summary
            ? `${summary.active} active · ${summary.pending} pending`
            : "Directory"
        }
        right={
          canManage ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Onboard person"
              style={styles.onboardBtn}
              onPress={() => setOnboardOpen(true)}
            >
              <Text style={styles.onboardBtnText}>Onboard</Text>
            </Pressable>
          ) : undefined
        }
      />

      <View style={styles.searchRow}>
        <View style={styles.searchGrow}>
          <SearchField
            placeholder="Search name or email"
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filter people"
          onPress={() => setFiltersOpen(true)}
          style={({ pressed }) => [
            styles.filterButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="options-outline" size={21} color={palette.textPrimary} />
          {activeFilterCount > 0 ? (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {activeFilterCount > 0 ? (
        <View style={styles.activeFilters}>
          <Text style={styles.activeFiltersText} numberOfLines={1}>
            {activeFilterLabels}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear filters"
            hitSlop={8}
            onPress={() => {
              setStatusFilter(undefined);
              setRoleFilter(undefined);
            }}
          >
            <Text style={styles.clearFiltersText}>Clear</Text>
          </Pressable>
        </View>
      ) : null}

      {error ? <InlineNotice message={error} /> : null}

      {loading ? (
        <ScreenSkeleton rows={5} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingVertical: spacing.md, gap: 0 }}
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
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                color={palette.gold}
                style={{ paddingVertical: spacing.md }}
              />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              title="No people found"
              body="Try another filter or onboard someone."
            />
          }
          renderItem={({ item, index }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${formatRole(item.role)}, ${item.status}`}
              style={[
                styles.row,
                index === 0 && styles.rowFirst,
                index === items.length - 1 && styles.rowLast,
                index !== items.length - 1 && styles.rowDivider,
              ]}
              onPress={() => openActions(item)}
            >
              <Avatar
                name={item.name}
                imageUri={item.profilePicUrl}
                size={42}
              />
              <View style={styles.rowBody}>
                <View style={styles.rowTop}>
                  <Text style={styles.rowName}>{item.name}</Text>
                  <StatusPill
                    label={humanizeStatus(item.status)}
                    tone={statusTone(item.status)}
                  />
                </View>
                <Text style={styles.rowMeta}>
                  {formatRole(item.role)}
                  {item.branch?.name
                    ? ` · ${item.branch.name}`
                    : item.zone?.name
                      ? ` · ${item.zone.name}`
                      : item.state?.name
                        ? ` · ${item.state.name}`
                        : ""}
                  {item.directorate
                    ? `\n${formatOffice(item.directorate.office)} · ${item.directorate.directorateName.replace(/\s+Directorate$/, "")}`
                    : ""}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}

      <BottomSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        scrollable
      >
        <SheetHeader
          title="Filter people"
          subtitle="Narrow the directory only when you need to."
          onClose={() => setFiltersOpen(false)}
        />
        {activeFilterCount > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset filters"
            hitSlop={8}
            onPress={() => {
              setStatusFilter(undefined);
              setRoleFilter(undefined);
            }}
            style={styles.resetInline}
          >
            <Text style={styles.clearFiltersText}>Reset filters</Text>
          </Pressable>
        ) : null}
        <Text style={styles.filterSection}>Status</Text>
        <ChipRow wrap>
          {STATUS_OPTIONS.map((opt) => (
            <Chip
              key={opt.label}
              label={opt.label}
              active={statusFilter === opt.value}
              onPress={() => setStatusFilter(opt.value)}
            />
          ))}
        </ChipRow>
        <Text style={styles.filterSection}>Role</Text>
        <ChipRow wrap>
          {ROLE_OPTIONS.map((opt) => (
            <Chip
              key={opt.label}
              label={opt.label}
              active={roleFilter === opt.value}
              onPress={() => setRoleFilter(opt.value)}
            />
          ))}
        </ChipRow>
      </BottomSheet>

      <BottomSheet
        visible={onboardOpen}
        onClose={requestCloseOnboard}
        scrollable
      >
        <SheetHeader
          title="Onboard person"
          subtitle="Invite a pastor, worker, or leader to the national register."
          onClose={requestCloseOnboard}
          closeDisabled={onboardBusy}
        />
        <Field
          label="Name"
          value={onboardForm.name}
          onChangeText={(name) => setOnboardForm((f) => ({ ...f, name }))}
        />
        <Field
          label="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          value={onboardForm.email}
          onChangeText={(email) => setOnboardForm((f) => ({ ...f, email }))}
        />
        <Field
          label="Phone (optional)"
          keyboardType="phone-pad"
          value={onboardForm.phone}
          onChangeText={(phone) => setOnboardForm((f) => ({ ...f, phone }))}
        />
        <OrgCascadeFields
          orgTree={allOrgStates}
          regions={orgTree.regions}
          value={onboardForm}
          onChange={(next) =>
            setOnboardForm((f) => ({
              ...f,
              ...next,
              ...(next.role && next.role !== f.role
                ? { serviceUnitId: "" }
                : {}),
            }))
          }
        />
        <View style={{ gap: spacing.md }}>
          <Text style={styles.fieldCaption}>Directorate seat (optional)</Text>
          <Text style={styles.fieldHint}>
            Assign this when the person serves or leads in a directorate,
            whether or not they are a pastor.
          </Text>
          <ChipRow wrap>
            <Chip
              label="No directorate"
              active={!onboardForm.hasDirectorateSeat}
              onPress={() =>
                setOnboardForm((f) => ({
                  ...f,
                  hasDirectorateSeat: false,
                  directorateId: "",
                  deskId: "",
                  office: "MEMBER",
                  serviceUnitId: "",
                }))
              }
            />
            <Chip
              label="Assign seat"
              active={onboardForm.hasDirectorateSeat}
              onPress={() =>
                setOnboardForm((f) => ({ ...f, hasDirectorateSeat: true }))
              }
            />
          </ChipRow>
          {onboardForm.hasDirectorateSeat ? (
            <View style={{ gap: spacing.md }}>
              <Text style={styles.fieldCaption}>Directorate</Text>
              {directorates === null ? (
                <ActivityIndicator color={palette.gold} />
              ) : directorates.length === 0 ? (
                <Text style={styles.fieldHint}>No directorates available.</Text>
              ) : (
                <ChipRow wrap>
                  {directorates.map((d) => (
                    <Chip
                      key={d.id}
                      label={d.name.replace(/\s+Directorate$/, "")}
                      active={onboardForm.directorateId === d.id}
                      onPress={() =>
                        setOnboardForm((f) => ({
                          ...f,
                          directorateId: d.id,
                          deskId: "",
                          serviceUnitId: "",
                        }))
                      }
                    />
                  ))}
                </ChipRow>
              )}
              {onboardForm.directorateId ? (
                <>
                  <Text style={styles.fieldCaption}>Directorate office</Text>
                  <ChipRow wrap>
                    {DIRECTORATE_OFFICES.map((o) => (
                      <Chip
                        key={o.value}
                        label={o.label}
                        active={onboardForm.office === o.value}
                        onPress={() =>
                          setOnboardForm((f) => ({
                            ...f,
                            office: o.value,
                            deskId: "",
                            ...(o.value === "MEMBER"
                              ? {}
                              : { serviceUnitId: "" }),
                          }))
                        }
                      />
                    ))}
                  </ChipRow>
                  {(onboardForm.office === "DESK_HEAD" ||
                    onboardForm.office === "DEPUTY_DESK_HEAD") &&
                  directorateDesks.length > 0 ? (
                    <>
                      <Text style={styles.fieldCaption}>Desk they lead</Text>
                      <ChipRow wrap>
                        {directorateDesks.map((desk) => (
                          <Chip
                            key={desk.id}
                            label={desk.name}
                            active={onboardForm.deskId === desk.id}
                            onPress={() =>
                              setOnboardForm((f) => ({ ...f, deskId: desk.id }))
                            }
                          />
                        ))}
                      </ChipRow>
                    </>
                  ) : null}
                  {(() => {
                    const units = serviceUnits.filter(
                      (u) =>
                        u.directorate.id === onboardForm.directorateId &&
                        u.coordinator === null &&
                        (!onboardForm.branchId ||
                          u.branch.id === onboardForm.branchId),
                    );
                    return onboardForm.office === "MEMBER" && units.length > 0 ? (
                      <>
                        <Text style={styles.fieldCaption}>
                          Service unit to coordinate (optional)
                        </Text>
                        <ChipRow wrap>
                          <Chip
                            label="None"
                            active={!onboardForm.serviceUnitId}
                            onPress={() =>
                              setOnboardForm((f) => ({ ...f, serviceUnitId: "" }))
                            }
                          />
                          {units.map((u) => (
                            <Chip
                              key={u.id}
                              label={`${u.unitType.name} · ${u.branch.name}`}
                              active={onboardForm.serviceUnitId === u.id}
                              onPress={() =>
                                setOnboardForm((f) => ({
                                  ...f,
                                  serviceUnitId: u.id,
                                  branchId: u.branch.id,
                                }))
                              }
                            />
                          ))}
                        </ChipRow>
                      </>
                    ) : null;
                  })()}
                </>
              ) : null}
            </View>
          ) : null}
        </View>
        {onboardError ? <InlineNotice message={onboardError} /> : null}
        <View style={styles.modalActions}>
          <View style={{ flex: 1 }}>
            <GhostButton
              label="Cancel"
              onPress={requestCloseOnboard}
              disabled={onboardBusy}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              label="Send invite"
              loading={onboardBusy}
              onPress={() => void submitOnboard()}
            />
          </View>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={Boolean(reassignPastor)}
        onClose={requestCloseReassign}
        scrollable
      >
        <SheetHeader
          title={`Reassign ${reassignPastor?.name ?? "person"}`}
          subtitle="Update role and organisation assignment."
          onClose={requestCloseReassign}
          closeDisabled={reassignBusy}
        />
        <OrgCascadeFields
          orgTree={allOrgStates}
          regions={orgTree.regions}
          value={reassignForm}
          onChange={setReassignForm}
        />
        <Field
          label="Move note (optional)"
          value={reassignNote}
          onChangeText={setReassignNote}
          placeholder="e.g. Transferred to cover Victoria Island"
        />
        {reassignError ? <InlineNotice message={reassignError} /> : null}
        <View style={styles.modalActions}>
          <View style={{ flex: 1 }}>
            <GhostButton
              label="Cancel"
              onPress={requestCloseReassign}
              disabled={reassignBusy}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              label="Save"
              loading={reassignBusy}
              onPress={() => void submitReassign()}
            />
          </View>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={actionPastor !== null}
        onClose={() => setActionPastor(null)}
      >
        {actionPastor ? (
          <>
            <SheetHeader
              title={actionPastor.name}
              subtitle={`${formatRole(actionPastor.role)} · ${actionPastor.email}`}
              onClose={() => setActionPastor(null)}
            />
            {canManage && actionPastor.status === UserStatus.PENDING ? (
              <Pressable
                accessibilityRole="button"
                style={styles.actionRow}
                onPress={() => resendInvite(actionPastor)}
              >
                <Text style={styles.actionRowText}>Resend invite</Text>
              </Pressable>
            ) : null}
            {canManage && actionPastor.status === UserStatus.ACTIVE ? (
              <Pressable
                accessibilityRole="button"
                style={styles.actionRow}
                onPress={() => openReassign(actionPastor)}
              >
                <Text style={styles.actionRowText}>Reassign</Text>
              </Pressable>
            ) : null}
            {canManage ? (
              <Pressable
                accessibilityRole="button"
                style={styles.actionRow}
                onPress={() => {
                  const target = actionPastor;
                  setActionPastor(null);
                  router.push({
                    pathname: "/moves",
                    params: { id: target.id, name: target.name },
                  });
                }}
              >
                <Text style={styles.actionRowText}>Move history</Text>
              </Pressable>
            ) : null}
            {canManage && actionPastor.status !== UserStatus.DEACTIVATED ? (
              <Pressable
                accessibilityRole="button"
                style={styles.actionRow}
                onPress={() => confirmDeactivate(actionPastor)}
              >
                <Text style={styles.actionRowDanger}>Deactivate</Text>
              </Pressable>
            ) : null}
          </>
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
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  searchGrow: {
    flex: 1,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.bgSurface,
  },
  pressed: {
    opacity: 0.82,
  },
  filterBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.gold,
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    ...typography.overline,
    color: palette.goldForeground,
    fontSize: 9,
  },
  activeFilters: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  activeFiltersText: {
    ...typography.footnote,
    color: palette.textMuted,
    flex: 1,
  },
  clearFiltersText: {
    ...typography.footnote,
    color: palette.goldText,
    fontWeight: "700",
  },
  resetInline: {
    alignSelf: "flex-end",
    minHeight: 32,
    justifyContent: "center",
  },
  filterSection: {
    ...typography.overline,
    color: palette.textMuted,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
    textTransform: "uppercase",
  },
  onboardBtn: {
    backgroundColor: palette.gold,
    borderRadius: radius.full,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  onboardBtnText: {
    ...typography.footnote,
    fontWeight: "700",
    color: palette.textPrimary,
  },
  fieldCaption: {
    ...typography.caption,
    color: palette.textMuted,
  },
  fieldHint: {
    ...typography.footnote,
    color: palette.textMuted,
    marginTop: -spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: palette.bgSurface,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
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
  rowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
    alignItems: "center",
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowName: {
    ...typography.bodyStrong,
    color: palette.textPrimary,
    flex: 1,
  },
  statusWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusText: {
    ...typography.caption,
    color: palette.textMuted,
    textTransform: "uppercase",
  },
  rowMeta: {
    ...typography.footnote,
    color: palette.textMuted,
    marginTop: 3,
  },
  error: {
    ...typography.footnote,
    color: palette.error,
    marginVertical: spacing.sm,
  },
  modalTitle: {
    ...typography.title2,
    color: palette.textPrimary,
  },
  modalSub: {
    ...typography.callout,
    color: palette.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  modalActions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  actionRow: {
    minHeight: 52,
    justifyContent: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
  },
  actionRowText: {
    ...typography.bodyStrong,
    color: palette.textPrimary,
  },
  actionRowDanger: {
    ...typography.bodyStrong,
    color: palette.error,
  },
});
