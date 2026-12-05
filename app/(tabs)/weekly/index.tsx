import { useCallback, useEffect, useRef, useState } from "react";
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
import { api, ApiError, type MyReportTemplate } from "@/src/lib/api";
import {
  canAccessAnnual,
  canAccessCouncil,
  canAccessEscalations,
  canAccessSummaries,
  canSubmitWeekly,
  isDistrictPastor,
  isHqUser,
  isRegionalPastor,
  isStatePastor,
  isZonalPastor,
} from "@/src/lib/auth";
import { useAuth } from "@/src/lib/session";
import { templateRoute, templateTitle } from "@/src/lib/report-template-labels";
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
import { DualHatSegmented } from "@/src/components/field-clarity";
import { WeekPicker } from "@/src/components/weekly/week-picker";
import { showAppAlert } from "@/src/components/premium/app-alert";
import {
  reportStatusLabel,
  reportStatusTone,
  rollupLabel,
  rollupTone,
} from "@/src/components/weekly/status";
import { layout, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


function compactDirectorateLabel(label: string): string {
  if (label.length <= 12) return label;
  const acronym = label
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return acronym.length >= 2 ? acronym : label;
}

function templateDueLabel(template: MyReportTemplate): string {
  if (template.cadence === "WEEKLY") return "Due Monday 12:00";
  if (template.cadence === "MONTHLY" && template.dueDay) {
    const suffix =
      template.dueDay === 1
        ? "st"
        : template.dueDay === 2
          ? "nd"
          : template.dueDay === 3
            ? "rd"
            : "th";
    return `Due ${template.dueDay}${suffix} of the month`;
  }
  return `${template.cadence.charAt(0)}${template.cadence.slice(1).toLowerCase()} report`;
}

export default function WeeklyIndexScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const router = useRouter();
  const routeParams = useLocalSearchParams<{ forward?: string }>();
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
  const [reportLine, setReportLine] = useState<"territory" | "directorate">(
    "territory",
  );
  const [directorateTemplates, setDirectorateTemplates] = useState<
    MyReportTemplate[] | null
  >(null);
  const [directorateError, setDirectorateError] = useState<string | null>(null);
  const autoForwardRequested = useRef(false);

  const canSubmit = canSubmitWeekly(user);
  const canOpenMonthlySummaries = canAccessSummaries(user);
  const isAdmin = user?.role === "ADMIN";
  const member = user?.role === "MEMBER";
  const districtPastor = isDistrictPastor(user);
  const zonal = isZonalPastor(user);
  const statePastor = isStatePastor(user);
  const regional = isRegionalPastor(user);
  const hq = isHqUser(user);
  const territoryPastor = Boolean(
    user?.role === "BRANCH_PASTOR" ||
      districtPastor ||
      zonal ||
      statePastor ||
      regional,
  );
  const missingHomeBranch = territoryPastor && !user?.branchId;
  const hasDirectorateLine = Boolean(
    user?.directorate?.directorateId ||
      user?.directorate?.directorateName ||
      user?.hrPersonnel,
  );
  const directorateLabel = user?.directorate?.directorateName
    ? user.directorate.directorateName.replace(/\s+Directorate$/i, "")
    : user?.hrPersonnel
      ? "HR Desk"
      : "Directorate";
  const showTerritory = reportLine === "territory";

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

  useEffect(() => {
    if (routeParams.forward === "zone") {
      setReportLine("territory");
    }
  }, [routeParams.forward]);

  useEffect(() => {
    if (
      loading ||
      autoForwardRequested.current ||
      routeParams.forward !== "zone" ||
      !zone
    ) {
      return;
    }
    autoForwardRequested.current = true;
    confirmForward("zone", outstandingBranches(zone.branches));
  }, [loading, routeParams.forward, zone]);

  useEffect(() => {
    if (
      reportLine !== "directorate" ||
      !hasDirectorateLine ||
      directorateTemplates !== null
    ) {
      return;
    }
    let active = true;
    setDirectorateError(null);
    api
      .listMyReportTemplates()
      .then((templates) => {
        if (active) setDirectorateTemplates(templates);
      })
      .catch(() => {
        if (active) setDirectorateError("Could not load directorate reports.");
      });
    return () => {
      active = false;
    };
  }, [directorateTemplates, hasDirectorateLine, reportLine]);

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

  const territorySubtitle = isAdmin || member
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
  const subtitle =
    reportLine === "directorate"
      ? `${directorateLabel} reports`
      : territorySubtitle;

  const heroMeta = [
    user?.branchName,
    [user?.zoneName, user?.stateName].filter(Boolean).join(" · "),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={styles.root}>
      <ReportsHero
        user={user}
        title="Reports"
        subtitle={subtitle}
        meta={heroMeta || null}
        topInset={insets.top}
        tone="light"
      />
      <KeyboardAwareScrollView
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
            tintColor={palette.gold}
            colors={[palette.gold]}
          />
        }
      >
        <View style={styles.body}>
          {hasDirectorateLine ? (
            <DualHatSegmented
              options={[
                { id: "territory", label: "Territory (Weekly)" },
                {
                  id: "directorate",
                  label: `${compactDirectorateLabel(directorateLabel)} reports`,
                },
              ]}
              value={reportLine}
              onChange={setReportLine}
            />
          ) : null}

          {reportLine === "directorate" ? (
            <>
              <SectionHeader
                title="Directorate reports"
                meta={directorateLabel}
              />
              {directorateError ? (
                <InlineNotice message={directorateError} />
              ) : null}
              {directorateTemplates === null && !directorateError ? (
                <ScreenSkeleton />
              ) : null}
              {directorateTemplates?.length === 0 ? (
                <EmptyPanel
                  icon="clipboard-outline"
                  title="No directorate report due"
                  body="Service-unit, desk, directorate, council and annual filings will appear here when they are due."
                />
              ) : null}
              {directorateTemplates?.slice(0, 4).map((template) => (
                <SurfaceCard key={template.id} style={styles.card}>
                  <Pressable
                    style={styles.row}
                    onPress={() =>
                      router.push({
                        pathname: "/weekly/duties",
                        params: { submit: template.id },
                      })
                    }
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.kicker}>
                        {templateRoute(template) ?? template.directorate.name}
                      </Text>
                      <Text style={styles.cardTitle}>
                        {templateTitle(template)}
                      </Text>
                      <Text style={styles.captionLine}>
                        {template.directorate.name} · {templateDueLabel(template)} · Tap to open the report form
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={palette.textMuted}
                    />
                  </Pressable>
                </SurfaceCard>
              ))}
              {directorateTemplates !== null ? (
                <PrimaryButton
                  label="Open all directorate duties"
                  onPress={() => router.push("/weekly/duties")}
                />
              ) : null}
            </>
          ) : null}

          {showTerritory && !loading && canAccessEscalations(user) ? (
            <SurfaceCard style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open territorial care queue"
                style={styles.row}
                onPress={() => router.push("/weekly/escalations" as never)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.kicker}>Territorial care</Text>
                  <Text style={styles.cardTitle}>Issues and support queue</Text>
                  <Text style={styles.captionLine}>
                    Acknowledge, escalate or resolve needs raised in weekly reports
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

          {showTerritory && !loading && canAccessEscalations(user) ? (
            <SurfaceCard style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open reporting follow-up queue"
                style={styles.row}
                onPress={() => router.push("/weekly/reporting-followups" as never)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.kicker}>Reporting follow-up</Text>
                  <Text style={styles.cardTitle}>Late and missing reports</Text>
                  <Text style={styles.captionLine}>
                    Track due reports, acknowledge follow-up and escalate upward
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

          {!loading && canAccessCouncil(user) ? (
            <SurfaceCard style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open quarterly council review"
                style={styles.row}
                onPress={() => router.push("/council" as never)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.kicker}>Quarterly council</Text>
                  <Text style={styles.cardTitle}>B5 review and follow-up</Text>
                  <Text style={styles.captionLine}>
                    Council dashboard, minutes, decisions and assigned follow-up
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

          {showTerritory && !loading && canAccessAnnual(user) ? (
            <SurfaceCard style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open annual territorial consolidation"
                style={styles.row}
                onPress={() => router.push("/annual" as never)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.kicker}>Annual consolidation</Text>
                  <Text style={styles.cardTitle}>Year in review</Text>
                  <Text style={styles.captionLine}>
                    Approved monthly rollups, quarterly totals and conference-ready sharing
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

          {showTerritory && !loading && canOpenMonthlySummaries ? (
            <SurfaceCard style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open monthly territory reports"
                style={styles.row}
                onPress={() => router.push("/summaries" as never)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.kicker}>Monthly territory report</Text>
                  <Text style={styles.cardTitle}>File or review B4</Text>
                  <Text style={styles.captionLine}>
                    Consolidated monthly reporting · due by the 7th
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

          {showTerritory && !isAdmin && !member ? (
            <SurfaceCard style={styles.weekCard}>
              <WeekPicker weekOf={weekOf} onChange={setWeekOf} />
            </SurfaceCard>
          ) : null}
          {error && showTerritory ? <InlineNotice message={error} /> : null}
          {showTerritory && missingHomeBranch && !loading ? (
            <InlineNotice message="Weekly submission is unavailable because no home branch is assigned to this account. Ask HR or Administration to assign your home branch; territory review remains available below." />
          ) : null}
          {loading && showTerritory ? <ScreenSkeleton /> : null}

          {showTerritory && !loading && canSubmit ? (
            <>
              <SectionHeader title="My branch" />
              <SurfaceCard style={styles.card}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.kicker}>
                      {user?.branchName ??
                        branchReport?.branch.name ??
                        "My branch"}
                    </Text>
                    <Text style={styles.cardTitle}>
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

          {showTerritory && !loading && !hasDirectorateLine ? (
            <SurfaceCard style={styles.card}>
              <Pressable
                style={styles.row}
                onPress={() => router.push("/weekly/duties")}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.kicker}>Directorate line</Text>
                  <Text style={styles.cardTitle}>Directorate duties</Text>
                  <Text style={styles.captionLine}>
                    Service-unit, desk, directorate, council and annual reports for your seats.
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

          {showTerritory && !loading && isAdmin ? (
            <EmptyPanel
              icon="document-text-outline"
              title="Nothing else to file"
              body="Weekly B1 reports are filed by branch pastors and flow up the territorial line — district, zone, state, region. Administration stays out of the reporting chain."
            />
          ) : null}

          {showTerritory && !loading && member ? (
            <EmptyPanel
              icon="document-text-outline"
              title="All your filings live in Directorate duties"
              body="Weekly service-unit reports and monthly desk/directorate reports are filed from the card above — there is no territorial line on a member account."
            />
          ) : null}

          {showTerritory && !loading && district ? (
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

          {showTerritory && !loading && zone ? (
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

          {showTerritory && !loading && state ? (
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

          {showTerritory && !loading && region ? (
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

          {showTerritory && !loading && hq && national ? (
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
      </KeyboardAwareScrollView>
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.bgBase,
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
    color: palette.textMuted,
  },
  kicker: {
    ...typography.overline,
    color: palette.textMuted,
  },
  cardTitle: {
    ...typography.title3,
    color: palette.textPrimary,
    marginTop: 2,
  },
  forwardRow: {
    gap: spacing.sm,
  },
});
