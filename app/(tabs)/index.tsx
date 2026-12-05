import { KeyboardAwareScrollView } from "@/src/components/ui";
import { RefreshControl, StyleSheet, View } from "react-native";
import { useCallback, useRef } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  isHqPastor,
  Role,
  type HqHomeTaskKind,
  type NotificationRecord,
} from "@repo/types";
import {
  FieldActionCard,
  FieldExtendedFab,
  FieldTopBar,
  RollupCorridorCard,
} from "@/src/components/field-clarity";
import { AttentionList } from "@/src/components/home/attention-list";
import { AttendanceTrend } from "@/src/components/home/attendance-trend";
import { HomeMetrics } from "@/src/components/home/home-metrics";
import {
  HomeErrorState,
  HomeSkeleton,
  RefreshErrorBanner,
} from "@/src/components/home/home-states";
import { AdminHome } from "@/src/components/home/admin-home";
import { MemberHome } from "@/src/components/home/member-home";
import { PastorHome } from "@/src/components/home/pastor-home";
import { RecentActivity } from "@/src/components/home/recent-activity";
import { WeeklyHealthCard } from "@/src/components/home/weekly-health-card";
import { useHomeDashboard } from "@/src/hooks/use-home-dashboard";
import { api } from "@/src/lib/api";
import { formatShortWeekLabel, todayWeekday } from "@/src/lib/format";
import { canAccessRoute } from "@/src/lib/auth";
import { openNotificationTarget } from "@/src/lib/notifications";
import { useAuth } from "@/src/lib/session";
import { useTheme } from "@/src/theme/theme-context";
import { layout, spacing } from "@/src/theme/tokens";

/** Re-fetches dashboard data each time the tab gains focus after mount. */
function useRefreshOnFocus(refresh: () => Promise<unknown>) {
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
}

const TASK_ROUTES: Record<
  HqHomeTaskKind,
  "/pastors" | "/weekly" | "/approvals" | "/org"
> = {
  PENDING_ONBOARDING: "/pastors",
  MISSED_REPORTS: "/weekly",
  PENDING_SUMMARY_APPROVALS: "/approvals",
  DIRECTORATE_VACANCIES: "/org",
};

function HqHome() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const { data, loading, refreshing, error, refreshError, refresh, retry } =
    useHomeDashboard();
  useRefreshOnFocus(refresh);

  const openPrimaryAction = () => {
    const route = data?.role && isHqPastor(data.role) ? "/approvals" : "/weekly";
    router.navigate(route as never);
  };

  const openTask = (kind: HqHomeTaskKind) => {
    router.navigate(TASK_ROUTES[kind] as never);
  };

  const openNotifications = () => router.push("/notifications" as never);

  const openNotification = useCallback(
    async (item: NotificationRecord) => {
      if (!item.readAt) {
        try {
          await api.markNotificationRead(item.id);
          void refresh();
        } catch {
          // Non-blocking — still open the linked screen.
        }
      }
      openNotificationTarget(item, (href) => router.navigate(href as never));
    },
    [refresh, router],
  );

  const subtitle = data?.weekLabel
    ? `${todayWeekday()} · Week ending ${formatShortWeekLabel(data.weekLabel)}`
    : "National HQ Operations";

  const submittedBranches = data?.weeklyReporting.submitted ?? 0;
  const totalBranches = data?.weeklyReporting.total ?? 0;
  const coveragePct =
    totalBranches > 0 ? Math.round((submittedBranches / totalBranches) * 100) : 0;

  return (
    <View style={[styles.root, { backgroundColor: palette.bgBase }]}>
      <FieldTopBar
        title={user?.name ?? "National HQ"}
        subtitle={subtitle}
        crest="HQ"
        avatarUrl={user?.profilePicUrl}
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
        <View style={styles.sheet}>
          {loading && !data ? <HomeSkeleton /> : null}
          {error && !data ? (
            <HomeErrorState message={error} onRetry={() => void retry()} />
          ) : null}

          {data ? (
            <>
              {refreshError ? (
                <RefreshErrorBanner message={refreshError} />
              ) : null}

              <FieldActionCard
                badge={
                  isHqPastor(data.role)
                    ? "Executive Oversight · HQ"
                    : "National Operations"
                }
                title={
                  isHqPastor(data.role)
                    ? "Review monthly summaries & approvals"
                    : "Inspect weekly national rollup"
                }
                subtitle={`${coveragePct}% national branch coverage (${submittedBranches}/${totalBranches} branches submitted).`}
                icon="checkmark-done"
                onPress={openPrimaryAction}
              />

              <RollupCorridorCard
                title="Live Rollup Corridor"
                pillLabel={
                  data.weekLabel
                    ? formatShortWeekLabel(data.weekLabel)
                    : "This Week"
                }
                fillPercent={Math.max(25, coveragePct)}
                onPressStop={() => router.navigate("/weekly" as never)}
                stops={[
                  {
                    label: "Branch",
                    stat: `${submittedBranches}/${totalBranches}`,
                    state: "done",
                  },
                  { label: "Zone", stat: "Rolling", state: "done" },
                  { label: "State", stat: "Verified", state: "done" },
                  {
                    label: "HQ",
                    stat: `${coveragePct}%`,
                    state: "active",
                  },
                ]}
              />

              <HomeMetrics dashboard={data} />
              <AttentionList
                tasks={data.tasks.filter((task) =>
                  canAccessRoute(user, TASK_ROUTES[task.kind]),
                )}
                onTaskPress={openTask}
              />
              <WeeklyHealthCard dashboard={data} onPress={openPrimaryAction} />
              <AttendanceTrend points={data.attendanceTrend} />
              <RecentActivity
                items={data.recentActivity.items}
                unreadCount={data.recentActivity.unreadCount}
                onItemPress={(item) => void openNotification(item)}
                onSeeAllPress={openNotifications}
              />
            </>
          ) : null}
        </View>
      </KeyboardAwareScrollView>

      {data && isHqPastor(data.role) ? (
        <FieldExtendedFab
          label="Review Approvals"
          icon="checkmark-circle-outline"
          onPress={openPrimaryAction}
        />
      ) : null}
    </View>
  );
}

export default function HomeScreen() {
  const { user, isHq } = useAuth();
  if (user?.role === Role.ADMIN) {
    return <AdminHome user={user} />;
  }
  if (user?.role === Role.MEMBER) {
    return <MemberHome user={user} />;
  }
  if (user && !isHq) {
    return <PastorHome user={user} />;
  }
  return <HqHome />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  sheet: {
    paddingHorizontal: layout.screenPad,
    paddingTop: 14,
    gap: 14,
  },
});
