import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  RollupStatus,
  computeWeekOf,
  getTodayInLagos,
  outstandingBranches,
  type DistrictSummaryResponse,
  type NationalSummaryResponse,
  type RegionSummaryResponse,
  type StateSummaryResponse,
  type WeeklyReportRecord,
  type ZoneReportBranchRow,
  type ZoneSummaryResponse,
} from "@repo/types";
import { api, ApiError } from "@/src/lib/api";
import {
  canSubmitWeekly,
  isDistrictPastor,
  isHqUser,
  isRegionalPastor,
  isStatePastor,
  isZonalPastor,
} from "@/src/lib/auth";
import { useAuth } from "@/src/lib/session";
import { PrimaryButton } from "@/src/components/ui";
import { StatusPill } from "@/src/components/premium/controls";
import { SectionHeader, SurfaceCard } from "@/src/components/premium/screen";
import {
  EmptyPanel,
  InlineNotice,
  ScreenSkeleton,
} from "@/src/components/premium/states";
import { SummaryStrip } from "@/src/components/weekly/branch-rows";
import { ExceptionCard } from "@/src/components/weekly/exceptions";
import { StateCard, ZoneCard } from "@/src/components/weekly/hierarchy";
import { TotalsCard } from "@/src/components/weekly/totals-card";
import { ReportsHero } from "@/src/components/weekly/reports-hero";
import { WeekPicker } from "@/src/components/weekly/week-picker";
import { showAppAlert } from "@/src/components/premium/app-alert";
import { FieldExtendedFab } from "@/src/components/field-clarity";
import {
  reportStatusLabel,
  reportStatusTone,
  rollupLabel,
  rollupTone,
} from "@/src/components/weekly/status";
import { useTheme } from "@/src/theme/theme-context";
import { colors, layout, spacing, typography } from "@/src/theme/tokens";

export default function WeeklyIndexScreen() {
  const { user } = useAuth();
  const { palette } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [weekOf, setWeekOf] = useState(() => computeWeekOf(getTodayInLagos()));
  const [branchReport, setBranchReport] = useState<WeeklyReportRecord | null>(
    null,
  );
  const [district, setDistrict] = useState<DistrictSummaryResponse | null>(
    null,
  );
  const [zone, setZone] = useState<ZoneSummaryResponse | null>(null);
  const [state, setState] = useState<StateSummaryResponse | null>(null);
  const [region, setRegion] = useState<RegionSummaryResponse | null>(null);
  const [national, setNational] = useState<NationalSummaryResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [branchKnown, setBranchKnown] = useState(true);
  const [forwarding, setForwarding] = useState(false);

  const canSubmit = canSubmitWeekly(user);
  const isAdmin = user?.role === "ADMIN";
  const member = user?.role === "MEMBER";
  const districtPastor = isDistrictPastor(user);
  const zonal = isZonalPastor(user);
  const statePastor = isStatePastor(user);
  const regional = isRegionalPastor(user);
  const hq = isHqUser(user);

  const load = useCallback(async () => {
    setError(null);
    let failed = false;
    const settle = <T,>(
      promise: Promise<T>,
      apply: (value: T) => void,
      onFail?: () => void,
    ): Promise<void> =>
      promise
        .then((value) => {
          apply(value);
        })
        .catch(() => {
          failed = true;
          onFail?.();
        });
    const tasks: Promise<void>[] = [];
    if (canSubmit) {
      tasks.push(
        settle(
          api.listWeeklyReports({ weekOf, perPage: 1 }),
          (res) => {
            setBranchReport(res.items[0] ?? null);
            setBranchKnown(true);
          },
          () => setBranchKnown(false),
        ),
      );
    } else {
      setBranchReport(null);
      setBranchKnown(true);
    }
    if (districtPastor)
      tasks.push(settle(api.getDistrictSummary(weekOf), setDistrict));
    if (zonal) tasks.push(settle(api.getZoneSummary(weekOf), setZone));
    if (statePastor) tasks.push(settle(api.getStateSummary(weekOf), setState));
    if (regional) tasks.push(settle(api.getRegionSummary(weekOf), setRegion));
    if (hq) tasks.push(settle(api.getNationalSummary(weekOf), setNational));
    await Promise.all(tasks);
    if (failed) {
      setError(
        "Could not reach the server. Check your connection and try again.",
      );
    }
    setLoading(false);
    setRefreshing(false);
  }, [canSubmit, districtPastor, hq, regional, statePastor, weekOf, zonal]);

  const retry = useCallback(() => {
    setLoading(true);
    void load();
  }, [load]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  function openReport(id: string) {
    router.push(`/weekly/${id}`);
  }

  function confirmForward(
    kind: "district" | "zone" | "state" | "region",
    outstanding: ZoneReportBranchRow[],
  ) {
    const waiting = outstanding.map((row) => row.branch.name);
    const coverage =
      waiting.length > 0
        ? `${waiting.length} still waiting: ${waiting.slice(0, 4).join(", ")}${
            waiting.length > 4 ? "…" : ""
          }. Forward anyway?`
        : "All in-scope reports are in. This sends the week upstream.";
    const title =
      kind === "district"
        ? "Forward district report?"
        : kind === "zone"
          ? "Forward zone report?"
          : kind === "state"
            ? "Forward state report?"
            : "Forward region report?";
    void (async () => {
      const ok = await showAppAlert(
        title,
        `${coverage} You can re-forward later if a late report makes it stale.`,
        { confirmLabel: "Forward", cancelLabel: "Cancel" },
      );
      if (!ok) return;
      setForwarding(true);
      setError(null);
      try {
        if (kind === "district") {
          setDistrict(await api.forwardDistrictReport(weekOf));
        } else if (kind === "zone") {
          setZone(await api.forwardZoneReport(weekOf));
        } else if (kind === "state") {
          setState(await api.forwardStateReport(weekOf));
        } else {
          setRegion(await api.forwardRegionReport(weekOf));
        }
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not forward this week.",
        );
      } finally {
        setForwarding(false);
      }
    })();
  }

  const subtitle = isAdmin || member
    ? "Directorate line"
    : hq
    ? "National weekly reports"
    : regional
      ? "Region weekly reports"
      : statePastor
        ? "State weekly reports"
        : zonal
          ? "Zone weekly reports"
          : districtPastor
            ? "District weekly reports"
            : "Your weekly report";

  const heroMeta = [
    user?.branchName,
    [user?.zoneName, user?.stateName].filter(Boolean).join(" · "),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={[styles.root, { backgroundColor: palette.bgBase }]}>
      <ReportsHero
        user={user}
        title="Reports"
        subtitle={user?.branchName ?? subtitle}
        meta={null}
        topInset={insets.top}
        tone="navy"
      />
      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: spacing.xxl + insets.bottom },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor={colors.gold}
            colors={[colors.gold]}
          />
        }
      >
        <View style={styles.body}>
          {!isAdmin && !member ? (
            <SurfaceCard style={styles.weekCard}>
              <WeekPicker weekOf={weekOf} onChange={setWeekOf} />
            </SurfaceCard>
          ) : null}
          {error ? <InlineNotice message={error} /> : null}
          {loading ? <ScreenSkeleton /> : null}

          {!loading && canSubmit ? (
            <>
              <SectionHeader title="My branch" />
              <SurfaceCard style={styles.card}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.kicker, { color: palette.textMuted }]}>
                      {user?.branchName ??
                        branchReport?.branch.name ??
                        "My branch"}
                    </Text>
                    <Text
                      style={[styles.cardTitle, { color: palette.textPrimary }]}
                    >
                      {branchReport
                        ? "Report submitted"
                        : branchKnown
                          ? "No report yet"
                          : "Status unavailable"}
                    </Text>
                  </View>
                  {branchReport ? (
                    <StatusPill
                      label={reportStatusLabel(branchReport.status)}
                      tone={reportStatusTone(branchReport.status)}
                    />
                  ) : (
                    <StatusPill
                      label={branchKnown ? "Due" : "Unknown"}
                      tone={branchKnown ? "warning" : "info"}
                    />
                  )}
                </View>
                {branchKnown || branchReport ? (
                  <PrimaryButton
                    label={branchReport ? "Open my report" : "Submit report"}
                    onPress={() => {
                      if (branchReport) {
                        router.push(`/weekly/${branchReport.id}`);
                        return;
                      }
                      router.push({
                        pathname: "/weekly/submit",
                        params: { weekOf },
                      });
                    }}
                  />
                ) : (
                  <PrimaryButton label="Try again" onPress={retry} />
                )}
              </SurfaceCard>
            </>
          ) : null}

          {!loading ? (
            <SurfaceCard style={styles.card}>
              <Pressable
                style={styles.row}
                onPress={() => router.push("/weekly/duties")}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.kicker, { color: palette.textMuted }]}>
                    Directorate line
                  </Text>
                  <Text
                    style={[styles.cardTitle, { color: palette.textPrimary }]}
                  >
                    Directorate duties
                  </Text>
                  <Text
                    style={[styles.captionLine, { color: palette.textMuted }]}
                  >
                    D1–D6 reports for your unit, desk and directorate seats.
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={palette.textMuted}
                />
              </Pressable>
            </SurfaceCard>
          ) : null}

          {!loading && isAdmin ? (
            <EmptyPanel
              icon="document-text-outline"
              title="Nothing else to file"
              body="Weekly B1 reports are filed by branch pastors and flow up the territorial line — district, zone, state, region. Administration stays out of the reporting chain."
            />
          ) : null}

          {!loading && member ? (
            <EmptyPanel
              icon="document-text-outline"
              title="All your filings live in Directorate duties"
              body="D1 weekly reports and the monthly D-forms are filed from the card above — there is no territorial line on a member account."
            />
          ) : null}

          {!loading && district ? (
            <>
              <SectionHeader title="District review" meta={district.district.name} />
              <ExceptionCard
                branches={district.branches}
                onOpenReport={openReport}
              />
              <SummaryStrip summary={district.summary} />
              {district.summary.submitted > 0 ? (
                <TotalsCard
                  title="District totals"
                  attendance={district.totals.attendance}
                  finance={district.totals.finance}
                />
              ) : null}
              <View style={styles.forwardRow}>
                <StatusPill
                  label={rollupLabel(district.rollup.status)}
                  tone={rollupTone(district.rollup.status)}
                />
                <PrimaryButton
                  label={
                    district.rollup.status === RollupStatus.FORWARDED
                      ? "Re-forward to zone"
                      : "Forward to zone"
                  }
                  loading={forwarding}
                  disabled={forwarding}
                  onPress={() =>
                    confirmForward(
                      "district",
                      outstandingBranches(district.branches),
                    )
                  }
                />
              </View>
              <ZoneCard
                zone={{
                  zone: district.district,
                  rollup: district.rollup,
                  forwarded: true,
                  totals: district.totals,
                  branches: district.branches,
                  summary: district.summary,
                }}
                onOpenReport={openReport}
              />
            </>
          ) : null}

          {!loading && zone ? (
            <>
              <SectionHeader title="Zone review" meta={zone.zone.name} />
              <ExceptionCard
                branches={zone.branches}
                onOpenReport={openReport}
              />
              <SummaryStrip summary={zone.summary} />
              {zone.summary.submitted > 0 ? (
                <TotalsCard
                  title="Zone totals"
                  attendance={zone.totals.attendance}
                  finance={zone.totals.finance}
                />
              ) : null}
              <View style={styles.forwardRow}>
                <StatusPill
                  label={rollupLabel(zone.rollup.status)}
                  tone={rollupTone(zone.rollup.status)}
                />
                <PrimaryButton
                  label={
                    zone.rollup.status === RollupStatus.FORWARDED
                      ? "Re-forward to state"
                      : "Forward to state"
                  }
                  loading={forwarding}
                  disabled={forwarding}
                  onPress={() =>
                    confirmForward("zone", outstandingBranches(zone.branches))
                  }
                />
              </View>
              <ZoneCard zone={zone} onOpenReport={openReport} />
            </>
          ) : null}

          {!loading && state ? (
            <>
              <SectionHeader title="State review" meta={state.state.name} />
              <ExceptionCard
                branches={state.zones.flatMap((item) => item.branches)}
                onOpenReport={openReport}
              />
              <SummaryStrip summary={state.summary} />
              {state.summary.submitted > 0 ? (
                <TotalsCard
                  title="State totals"
                  attendance={state.totals.attendance}
                  finance={state.totals.finance}
                />
              ) : null}
              <View style={styles.forwardRow}>
                <StatusPill
                  label={rollupLabel(state.rollup.status)}
                  tone={rollupTone(state.rollup.status)}
                />
                <PrimaryButton
                  label={
                    state.rollup.status === RollupStatus.FORWARDED
                      ? "Re-forward to HQ"
                      : "Forward to HQ"
                  }
                  loading={forwarding}
                  disabled={forwarding}
                  onPress={() =>
                    confirmForward(
                      "state",
                      outstandingBranches(
                        state.zones.flatMap((item) => item.branches),
                      ),
                    )
                  }
                />
              </View>
              {state.zones.map((item) => (
                <ZoneCard
                  key={item.zone.id}
                  zone={item}
                  onOpenReport={openReport}
                />
              ))}
            </>
          ) : null}

          {!loading && region ? (
            <>
              <SectionHeader title="Region review" meta={region.region.name} />
              <ExceptionCard
                branches={region.states.flatMap((item) => item.branches)}
                onOpenReport={openReport}
              />
              <SummaryStrip summary={region.summary} />
              {region.summary.submitted > 0 ? (
                <TotalsCard
                  title="Region totals"
                  attendance={region.totals.attendance}
                  finance={region.totals.finance}
                />
              ) : null}
              <View style={styles.forwardRow}>
                <StatusPill
                  label={rollupLabel(region.rollup.status)}
                  tone={rollupTone(region.rollup.status)}
                />
                <PrimaryButton
                  label={
                    region.rollup.status === RollupStatus.FORWARDED
                      ? "Re-forward to HQ"
                      : "Forward to HQ"
                  }
                  loading={forwarding}
                  disabled={forwarding}
                  onPress={() =>
                    confirmForward(
                      "region",
                      outstandingBranches(
                        region.states.flatMap((item) => item.branches),
                      ),
                    )
                  }
                />
              </View>
              {region.states.map((item) => (
                <StateCard
                  key={item.state.id}
                  state={{
                    state: item.state,
                    rollup: item.rollup,
                    totals: item.totals,
                    zones: [
                      {
                        zone: { id: item.state.id, name: item.state.name },
                        rollup: item.rollup,
                        forwarded: item.forwarded,
                        totals: item.totals,
                        branches: item.branches,
                        summary: item.summary,
                      },
                    ],
                    summary: item.summary,
                  }}
                  onOpenReport={openReport}
                />
              ))}
            </>
          ) : null}

          {!loading && hq && national ? (
            <>
              <SectionHeader title="National overview" />
              <ExceptionCard
                branches={national.states.flatMap((item) =>
                  item.zones.flatMap((zoneItem) => zoneItem.branches),
                )}
                onOpenReport={openReport}
              />
              <SummaryStrip summary={national.summary} />
              {national.summary.submitted > 0 ? (
                <TotalsCard
                  title="National totals"
                  attendance={national.totals.attendance}
                  finance={national.totals.finance}
                />
              ) : null}
              {national.states.length === 0 ? (
                <EmptyPanel
                  icon="flag-outline"
                  title="Nothing forwarded yet"
                  body="State reports appear here after state pastors forward the week. Coverage gaps stay with the state until then."
                />
              ) : (
                national.states.map((item) => (
                  <StateCard
                    key={item.state.id}
                    state={item}
                    onOpenReport={openReport}
                  />
                ))
              )}
            </>
          ) : null}
        </View>
      </ScrollView>
      {canSubmit ? (
        <FieldExtendedFab
          label={branchReport ? "Open My Report" : "Submit Report"}
          icon={branchReport ? "document-text-outline" : "add"}
          onPress={() => {
            if (branchReport) {
              router.push(`/weekly/${branchReport.id}`);
              return;
            }
            router.push({
              pathname: "/weekly/submit",
              params: { weekOf },
            });
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgBase,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  body: {
    paddingHorizontal: layout.screenPad,
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  weekCard: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  card: {
    padding: spacing.md,
    gap: spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  captionLine: {
    ...typography.caption,
    color: colors.textMuted,
  },
  kicker: {
    ...typography.overline,
    color: colors.textMuted,
  },
  cardTitle: {
    ...typography.title3,
    color: colors.textPrimary,
    marginTop: 2,
  },
  forwardRow: {
    gap: spacing.sm,
  },
});
