import { KeyboardAwareScrollView } from "@/src/components/ui";
import { RefreshControl, StyleSheet, View } from "react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NotificationRecord } from "@repo/types";
import {
  DualHatSegmented,
  FieldActionCard,
  FieldExtendedFab,
  FieldTopBar,
  RollupCorridorCard,
} from "@/src/components/field-clarity";
import { AttendanceTrend } from "@/src/components/home/attendance-trend";
import { BranchHomeMetrics } from "@/src/components/home/branch-home-metrics";
import { BranchMonthSnapshot } from "@/src/components/home/branch-month-snapshot";
import { DirectorateCard } from "@/src/components/home/directorate-card";
import { HrDeskCard } from "@/src/components/home/hr-desk";
import {
  HomeErrorState,
  HomeSkeleton,
  RefreshErrorBanner,
} from "@/src/components/home/home-states";
import { RecentActivity } from "@/src/components/home/recent-activity";
import { RegionActionNudge } from "@/src/components/home/region-action-nudge";
import { RegionStateAttention } from "@/src/components/home/region-state-attention";
import { StateActionNudge } from "@/src/components/home/state-action-nudge";
import { StateZoneAttention } from "@/src/components/home/state-zone-attention";
import { ZoneActionNudge } from "@/src/components/home/zone-action-nudge";
import {
  ScopeHomeMetrics,
  ZoneHomeMetrics,
} from "@/src/components/home/zone-home-metrics";
import { ExceptionCard } from "@/src/components/weekly/exceptions";
import { usePastorHome } from "@/src/hooks/use-pastor-home";
import { api, type AuthUser } from "@/src/lib/api";
import {
  canSubmitWeekly,
  isRegionalPastor,
  isStatePastor,
  isZonalPastor,
} from "@/src/lib/auth";
import { openNotificationTarget } from "@/src/lib/notifications";
import { useAuth } from "@/src/lib/session";
import { useTheme } from "@/src/theme/theme-context";
import { layout, spacing } from "@/src/theme/tokens";

export function PastorHome({ user }: { user: AuthUser }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const { refreshUser } = useAuth();
  const [hat, setHat] = useState<"territory" | "directorate">("territory");
  const { data, loading, refreshing, error, refreshError, refresh, retry } =
    usePastorHome(user);
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void refresh();
    }, [refresh]),
  );

  const canSubmit = canSubmitWeekly(user);
  const zonal = isZonalPastor(user);
  const statePastor = isStatePastor(user);
  const regional = isRegionalPastor(user);
  const branchName = data?.branch?.name ?? user.branchName ?? null;
  const branchLocation = [data?.branch?.zoneName, data?.branch?.stateName]
    .filter(Boolean)
    .join(" · ");

  const hasDirectorateSeat = Boolean(
    user.directorate?.directorateId ||
      user.directorate?.directorateName ||
      user.hrPersonnel,
  );
  const directorateLabel = user.directorate?.directorateName
    ? user.directorate.directorateName.replace(/\s+Directorate$/i, "")
    : user.hrPersonnel
      ? "HR Desk"
      : "Directorate";

  useEffect(() => {
    if (user.branchId && !user.branchName) {
      void refreshUser();
    }
  }, [refreshUser, user.branchId, user.branchName]);

  const openReports = () => router.navigate("/weekly" as never);
  const openNotifications = () => router.push("/notifications" as never);

  const openReportNudge = () => {
    if (!data) return;
    const { thisWeek } = data;
    if (!thisWeek.report && thisWeek.submissionState === "PENDING") {
      router.push({
        pathname: "/weekly/submit",
        params: { weekOf: thisWeek.weekOf },
      });
      return;
    }
    if (thisWeek.report && !thisWeek.report.editable) {
      router.navigate(`/weekly/${thisWeek.report.id}` as never);
      return;
    }
    openReports();
  };

  const openNotification = useCallback(
    async (item: NotificationRecord) => {
      if (!item.readAt) {
        try {
          await api.markNotificationRead(item.id);
          void refresh();
        } catch {
          // Non-blocking
        }
      }
      openNotificationTarget(item, (href) => router.navigate(href as never));
    },
    [refresh, router],
  );

  const heroSubtitle = regional
    ? (data?.region?.region.name ?? user.regionName ?? "Regional Office")
    : statePastor
      ? (data?.state?.state.name ?? user.stateName ?? "State Office")
      : zonal
        ? (data?.zone?.zone.name ?? user.zoneName ?? branchName ?? "Zonal Office")
        : (branchName ?? branchLocation ?? "Branch Office");

  const crest = regional
    ? "RP"
    : statePastor
      ? "SP"
      : zonal
        ? "ZP"
        : "BP";

  const branchTrendSubtitle = branchName
    ? `Last six weeks · ${branchName}`
    : "Last six weeks";

  const branchSubmitted = Boolean(data?.thisWeek?.report);
  const zoneForwarded = data?.zone?.rollup.status === "FORWARDED";
  const directorateReportType =
    user.directorate?.office === "DIRECTOR" ||
    user.directorate?.office === "DEPUTY_DIRECTOR"
      ? "Monthly Directorate Report"
      : user.directorate?.office === "DESK_HEAD" ||
          user.directorate?.office === "DEPUTY_DESK_HEAD"
        ? "Monthly Desk Report"
        : null;
  const zoneIn = data?.zone
    ? `${data.zone.branches.filter((b) => b.report).length}/${data.zone.branches.length}`
    : "Zone";

  const corridorFill = regional
    ? 82
    : statePastor
      ? 68
      : zonal
        ? 48
        : branchSubmitted
          ? 36
          : 16;

  return (
    <View style={[styles.root, { backgroundColor: palette.bgBase }]}>
      <FieldTopBar
        title={user.name}
        subtitle={
          hasDirectorateSeat
            ? `${heroSubtitle} · ${directorateLabel}`
            : heroSubtitle
        }
        crest={crest}
        avatarUrl={user.profilePicUrl}
        unreadCount={data?.recentActivity.unreadCount ?? 0}
        onNotifications={openNotifications}
        synced={!refreshError}
      />

      <KeyboardAwareScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 92 + insets.bottom },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={palette.gold}
            colors={[palette.gold]}
          />
        }
      >
        <View style={styles.body}>
          {hasDirectorateSeat ? (
            <DualHatSegmented
              options={[
                { id: "territory", label: "Territory" },
                { id: "directorate", label: directorateLabel },
              ]}
              value={hat}
              onChange={setHat}
            />
          ) : null}

          {loading && !data ? <HomeSkeleton /> : null}
          {error && !data ? (
            <HomeErrorState message={error} onRetry={() => void retry()} />
          ) : null}

          {data && refreshError ? (
            <RefreshErrorBanner message={refreshError} />
          ) : null}

          {data && hat === "territory" ? (
            <>
              {canSubmit && data.branch ? (
                <FieldActionCard
                  badge={
                    branchSubmitted
                      ? "Submitted · Editable"
                      : "Action Due Tonight · 10 PM"
                  }
                  title={
                    branchSubmitted
                      ? `Week report received (${data.thisWeek.weekLabel})`
                      : "Submit Sunday weekly report"
                  }
                  subtitle={
                    branchSubmitted
                      ? "Tap to view or update your submitted figures."
                      : "Log attendance, service units & finance in under 60 seconds."
                  }
                  done={branchSubmitted}
                  onPress={openReportNudge}
                />
              ) : null}

              <RollupCorridorCard
                title="Live Rollup Corridor"
                pillLabel={data.thisWeek.weekLabel}
                fillPercent={corridorFill}
                onPressStop={openReports}
                stops={[
                  {
                    label: "Branch",
                    stat: branchSubmitted ? "Sent" : "Pending",
                    state: branchSubmitted ? "done" : "active",
                  },
                  {
                    label: "Zone",
                    stat: zoneIn,
                    state: zonal ? "active" : branchSubmitted ? "done" : "idle",
                  },
                  {
                    label: "State",
                    stat: statePastor ? "Active" : "Rollup",
                    state: statePastor ? "active" : regional ? "done" : "idle",
                  },
                  {
                    label: "HQ",
                    stat: "Sun 10 PM",
                    state: "idle",
                  },
                ]}
              />

              {data.zone ? (
                <>
                  <ZoneActionNudge zone={data.zone} onPress={openReports} />
                  <ZoneHomeMetrics zone={data.zone} />
                  <ExceptionCard
                    branches={data.zone.branches}
                    onOpenReport={(reportId) =>
                      router.navigate(`/weekly/${reportId}` as never)
                    }
                  />
                  {(data.zoneAttendanceTrend ?? []).length > 0 ? (
                    <AttendanceTrend
                      points={data.zoneAttendanceTrend ?? []}
                      subtitle={
                        data.zone?.zone.name
                          ? `Last six weeks · ${data.zone.zone.name}`
                          : "Last six weeks"
                      }
                    />
                  ) : null}
                  {data.zoneMonth ? (
                    <BranchMonthSnapshot
                      month={data.zoneMonth}
                      unitLabel="branches"
                    />
                  ) : null}
                </>
              ) : null}

              {data.region ? (
                <>
                  <RegionActionNudge region={data.region} onPress={openReports} />
                  <ScopeHomeMetrics
                    section={`This week · ${data.region.region.name}`}
                    attendance={data.region.totals.attendance}
                    finance={data.region.totals.finance}
                  />
                  <RegionStateAttention
                    region={data.region}
                    onPress={openReports}
                  />
                  {(data.regionAttendanceTrend ?? []).length > 0 ? (
                    <AttendanceTrend
                      points={data.regionAttendanceTrend ?? []}
                      subtitle={`Last six weeks · ${data.region.region.name}`}
                    />
                  ) : null}
                  {data.regionMonth ? (
                    <BranchMonthSnapshot
                      month={data.regionMonth}
                      unitLabel="branches"
                    />
                  ) : null}
                </>
              ) : null}

              {data.state ? (
                <>
                  <StateActionNudge state={data.state} onPress={openReports} />
                  <ScopeHomeMetrics
                    section={`This week · ${data.state.state.name}`}
                    attendance={data.state.totals.attendance}
                    finance={data.state.totals.finance}
                  />
                  <StateZoneAttention
                    state={data.state}
                    onPress={openReports}
                  />
                  {(data.stateAttendanceTrend ?? []).length > 0 ? (
                    <AttendanceTrend
                      points={data.stateAttendanceTrend ?? []}
                      subtitle={`Last six weeks · ${data.state.state.name}`}
                    />
                  ) : null}
                  {data.stateMonth ? (
                    <BranchMonthSnapshot
                      month={data.stateMonth}
                      unitLabel="branches"
                    />
                  ) : null}
                </>
              ) : null}

              {data.branch &&
              canSubmit &&
              !data.zone &&
              !data.state &&
              !data.region ? (
                <>
                  <BranchHomeMetrics report={data.thisWeek.report} />
                  <AttendanceTrend
                    points={data.attendanceTrend}
                    subtitle={branchTrendSubtitle}
                  />
                  {data.month ? (
                    <BranchMonthSnapshot month={data.month} />
                  ) : null}
                </>
              ) : null}

              <RecentActivity
                items={data.recentActivity.items}
                unreadCount={data.recentActivity.unreadCount}
                onItemPress={(item) => void openNotification(item)}
                onSeeAllPress={openNotifications}
              />
            </>
          ) : null}

          {hat === "directorate" ? (
            <>
              <RollupCorridorCard
                title={`Directorate Ladder · ${directorateLabel}`}
                pillLabel="Unit → directorate"
                fillPercent={62}
                stops={[
                  { label: "Weekly unit", stat: "Mon 12:00", state: "done", code: "1" },
                  { label: "Monthly unit", stat: "3rd", state: "done", code: "2" },
                  { label: "Monthly desk", stat: "5th", state: "done", code: "3" },
                  { label: "Directorate", stat: "7th", state: "active", code: "4" },
                ]}
              />
              <DirectorateCard user={user} />
              <HrDeskCard user={user} />
            </>
          ) : null}
        </View>
      </KeyboardAwareScrollView>

      {hat === "territory" && data?.thisWeek && (zonal || canSubmit) ? (
        <FieldExtendedFab
          label={
            zonal
              ? zoneForwarded
                ? "Zone Forwarded"
                : "Forward Zone"
              : branchSubmitted
                ? "Edit Report"
                : "Submit Report"
          }
          icon={
            zonal ? "send" : branchSubmitted ? "create-outline" : "add"
          }
          onPress={
            zonal
              ? () => router.push("/weekly?forward=zone" as never)
              : openReportNudge
          }
        />
      ) : null}
      {hat === "directorate" && hasDirectorateSeat ? (
        <FieldExtendedFab
          label={
            directorateReportType ? `File ${directorateReportType}` : "File Report"
          }
          icon="send"
          onPress={() => router.push("/weekly/duties" as never)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  body: {
    paddingHorizontal: layout.screenPad,
    gap: 14,
    paddingTop: 14,
  },
});
