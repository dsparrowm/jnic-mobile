import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  computeWeekOf,
  formatWeekEndingLabel,
  listDaysOfWeek,
  NO_SERVICE_NOTE_MIN,
  type WeeklyReportInput,
  type WeeklyReportRecord,
} from "@repo/types";
import { Field, GhostButton, PrimaryButton } from "@/src/components/ui";
import { BottomSheet } from "@/src/components/premium/bottom-sheet";
import { InlineNotice } from "@/src/components/premium/states";
import { SheetHeader } from "@/src/components/premium/sheet-header";
import { SurfaceCard } from "@/src/components/premium/screen";
import { formatCount, formatMoney } from "@/src/lib/format";
import { colors, fonts, radius, spacing, typography } from "@/src/theme/tokens";
import { useTheme } from "@/src/theme/theme-context";

export type WeeklyFormValues = WeeklyReportInput;

type DraftValues = {
  serviceDate: string;
  menCount: string;
  womenCount: string;
  youthCount: string;
  childrenCount: string;
  midweekAttendance: string;
  firstTimeVisitors: string;
  newConverts: string;
  followUpVisits: string;
  unitsActive: string;
  outreachHeld: string;
  tithe: string;
  offering: string;
  other: string;
  noServiceNote: string;
  pastoralIssues: string;
  prayerRequests: string;
  nextWeekPlans: string;
};

function toDraft(
  report: WeeklyReportRecord | null | undefined,
  defaultServiceDate: string,
): DraftValues {
  return {
    serviceDate: report?.serviceDate ?? defaultServiceDate,
    menCount: report ? String(report.attendance?.menCount ?? 0) : "",
    womenCount: report ? String(report.attendance?.womenCount ?? 0) : "",
    youthCount: report ? String(report.attendance?.youthCount ?? 0) : "",
    childrenCount: report ? String(report.attendance?.childrenCount ?? 0) : "",
    midweekAttendance: report ? String(report.attendance?.midweekAttendance ?? 0) : "",
    firstTimeVisitors: report ? String(report.attendance?.firstTimeVisitors ?? 0) : "",
    newConverts: report ? String(report.attendance?.newConverts ?? 0) : "",
    followUpVisits: report ? String(report.attendance?.followUpVisits ?? 0) : "",
    unitsActive: report ? String(report.attendance?.unitsActive ?? 0) : "",
    outreachHeld: report ? String(report.attendance?.outreachHeld ?? 0) : "",
    tithe: report ? formatAmount(String(report.finance?.tithe ?? 0)) : "",
    offering: report ? formatAmount(String(report.finance?.offering ?? 0)) : "",
    other: report ? formatAmount(String(report.finance?.other ?? 0)) : "",
    noServiceNote: report?.noServiceNote ?? "",
    pastoralIssues: report?.pastoralIssues ?? "",
    prayerRequests: report?.prayerRequests ?? "",
    nextWeekPlans: report?.nextWeekPlans ?? "",
  };
}

function parseCount(value: string): number | null {
  const trimmed = value.replace(/[^0-9]/g, "");
  if (trimmed === "") return null;
  const next = Number.parseInt(trimmed, 10);
  return Number.isFinite(next) && next >= 0 ? next : null;
}

function parseAmount(value: string): number | null {
  const cleaned = value.replace(/[^0-9.]/g, "");
  if (cleaned === "" || cleaned === ".") return null;
  const next = Number.parseFloat(cleaned);
  return Number.isFinite(next) && next >= 0 ? next : null;
}

function formatAmount(value: string): string {
  const cleaned = value.replace(/[^0-9.]/g, "");
  if (cleaned === "") return "";
  const [whole = "0", ...rest] = cleaned.split(".");
  const grouped = Number.parseInt(whole || "0", 10).toLocaleString("en-NG");
  if (rest.length === 0) return grouped;
  return `${grouped}.${rest.join("").slice(0, 2)}`;
}

function weekdayShort(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "Africa/Lagos",
  }).format(new Date(`${date}T12:00:00Z`));
}

function dayNumber(date: string): string {
  return date.slice(8, 10);
}

export function WeeklyReportFields({
  existingReport,
  defaultServiceDate,
  branchName,
  serviceUnits,
  loading,
  error,
  onSubmit,
}: {
  existingReport?: WeeklyReportRecord | null;
  defaultServiceDate: string;
  branchName?: string | null;
  serviceUnits?: { id: string; name: string; directorateName: string }[];
  loading?: boolean;
  error?: string | null;
  onSubmit: (values: WeeklyFormValues) => Promise<void>;
}) {
  const locked = existingReport ? !existingReport.editable : false;
  const { palette } = useTheme();
  const [values, setValues] = useState<DraftValues>(() =>
    toDraft(existingReport, defaultServiceDate),
  );
  const [activeUnitIds, setActiveUnitIds] = useState<string[]>(
    () => existingReport?.attendance?.activeUnitIds ?? [],
  );
  const toggleUnit = (id: string) =>
    setActiveUnitIds((current) =>
      current.includes(id) ? current.filter((u) => u !== id) : [...current, id],
    );
  const [noService, setNoService] = useState(() =>
    Boolean(existingReport?.noServiceNote),
  );
  const [dateOpen, setDateOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setValues(toDraft(existingReport, defaultServiceDate));
    setNoService(Boolean(existingReport?.noServiceNote));
    setFormError(null);
  }, [existingReport, defaultServiceDate]);

  const weekOf = values.serviceDate ? computeWeekOf(values.serviceDate) : "";
  const weekDays = useMemo(
    () => (weekOf ? listDaysOfWeek(weekOf) : []),
    [weekOf],
  );
  const weekEnding = weekOf ? formatWeekEndingLabel(weekOf) : "—";
  const disabled = locked || loading || noService;

  const men = parseCount(values.menCount);
  const women = parseCount(values.womenCount);
  const youth = parseCount(values.youthCount);
  const children = parseCount(values.childrenCount);
  const midweek = parseCount(values.midweekAttendance);
  const visitors = parseCount(values.firstTimeVisitors);
  const converts = parseCount(values.newConverts);
  const followUps = parseCount(values.followUpVisits);
  const unitsActive = parseCount(values.unitsActive);
  const hasUnitList = (serviceUnits?.length ?? 0) > 0;
  const outreach = parseCount(values.outreachHeld);
  const tithe = parseAmount(values.tithe);
  const offering = parseAmount(values.offering);
  const other = parseAmount(values.other);

  const attendanceTotal =
    (men ?? 0) + (women ?? 0) + (youth ?? 0) + (children ?? 0);
  const financeTotal = (tithe ?? 0) + (offering ?? 0) + (other ?? 0);
  const allZero =
    attendanceTotal === 0 && (midweek ?? 0) === 0 && financeTotal === 0;

  function parsedValues(): WeeklyFormValues | null {
    if (!values.serviceDate) return null;
    const trimOrNull = (s: string) => {
      const next = s.trim();
      return next.length ? next : null;
    };
    if (noService) {
      const note = values.noServiceNote.trim();
      if (note.length < NO_SERVICE_NOTE_MIN) return null;
      return {
        serviceDate: values.serviceDate,
        menCount: 0,
        womenCount: 0,
        youthCount: 0,
        childrenCount: 0,
        midweekAttendance: 0,
        firstTimeVisitors: 0,
        newConverts: 0,
        followUpVisits: 0,
        unitsActive: 0,
        activeUnitIds: [],
        outreachHeld: 0,
        tithe: 0,
        offering: 0,
        other: 0,
        currency: "NGN",
        noServiceNote: note,
        pastoralIssues: trimOrNull(values.pastoralIssues),
        prayerRequests: trimOrNull(values.prayerRequests),
        nextWeekPlans: trimOrNull(values.nextWeekPlans),
      };
    }
    if (
      men === null ||
      women === null ||
      youth === null ||
      children === null ||
      tithe === null ||
      offering === null ||
      other === null
    ) {
      return null;
    }
    return {
      serviceDate: values.serviceDate,
      menCount: men,
      womenCount: women,
      youthCount: youth,
      childrenCount: children,
      midweekAttendance: midweek ?? 0,
      firstTimeVisitors: visitors ?? 0,
      newConverts: converts ?? 0,
      followUpVisits: followUps ?? 0,
      unitsActive: hasUnitList ? activeUnitIds.length : (unitsActive ?? 0),
      activeUnitIds: hasUnitList ? activeUnitIds : undefined,
      outreachHeld: outreach ?? 0,
      tithe,
      offering,
      other,
      currency: "NGN",
      pastoralIssues: trimOrNull(values.pastoralIssues),
      prayerRequests: trimOrNull(values.prayerRequests),
      nextWeekPlans: trimOrNull(values.nextWeekPlans),
    };
  }

  function requestConfirm() {
    setFormError(null);
    const next = parsedValues();
    if (!next) {
      setFormError(
        noService
          ? "Add a short reason the branch did not meet."
          : "Enter a number in every field, or mark that there was no service.",
      );
      return;
    }
    if (!noService && allZero) {
      setFormError(
        "If the branch did not meet this week, mark No service before sending.",
      );
      return;
    }
    setConfirmOpen(true);
  }

  return (
    <View style={styles.form}>
      {locked ? (
        <InlineNotice message="This report is locked after your zone forwarded it and can no longer be edited." />
      ) : null}

      <Text style={[styles.section, { color: palette.textMuted }]}>Service</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Service date"
        disabled={locked || loading}
        onPress={() => setDateOpen(true)}
        style={({ pressed }) => [
          styles.dateField,
          { backgroundColor: palette.bgSubtle, borderColor: palette.border },
          pressed && !locked && styles.pressed,
        ]}
      >
        <Text style={[styles.dateLabel, { color: palette.textMuted }]}>Service date</Text>
        <Text style={[styles.dateValue, { color: palette.textPrimary }]}>
          {values.serviceDate
            ? formatWeekEndingLabel(values.serviceDate)
            : "Choose a day"}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{
          checked: noService,
          disabled: locked || Boolean(loading),
        }}
        disabled={locked || loading}
        onPress={() => {
          setNoService((current) => !current);
          setFormError(null);
        }}
        style={({ pressed }) => [
          styles.checkRow,
          { backgroundColor: palette.bgSubtle },
          pressed && styles.pressed,
        ]}
      >
        <View
          style={[
            styles.checkbox,
            { borderColor: palette.border, backgroundColor: palette.bgSurface },
            noService && [
              styles.checkboxOn,
              { backgroundColor: palette.gold, borderColor: palette.gold },
            ],
          ]}
        >
          {noService ? (
            <Ionicons name="checkmark" size={16} color={palette.goldForeground} />
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.checkTitle, { color: palette.textPrimary }]}>No service this week</Text>
          <Text style={[styles.checkBody, { color: palette.textMuted }]}>
            Sends zeros for attendance and finance if the branch did not meet.
          </Text>
        </View>
      </Pressable>

      {noService ? (
        <Field
          label="Why was there no service?"
          placeholder="e.g. Venue unavailable, public holiday"
          value={values.noServiceNote}
          onChangeText={(noServiceNote) =>
            setValues((current) => ({ ...current, noServiceNote }))
          }
          multiline
          maxLength={500}
        />
      ) : null}

      <Text style={[styles.section, { color: palette.textMuted }]}>Attendance</Text>
      <CountField
        label="Men"
        value={values.menCount}
        disabled={disabled}
        onChange={(menCount) =>
          setValues((current) => ({ ...current, menCount }))
        }
      />
      <CountField
        label="Women"
        value={values.womenCount}
        disabled={disabled}
        onChange={(womenCount) =>
          setValues((current) => ({ ...current, womenCount }))
        }
      />
      <CountField
        label="Youth"
        value={values.youthCount}
        disabled={disabled}
        onChange={(youthCount) =>
          setValues((current) => ({ ...current, youthCount }))
        }
      />
      <CountField
        label="Children"
        value={values.childrenCount}
        disabled={disabled}
        onChange={(childrenCount) =>
          setValues((current) => ({ ...current, childrenCount }))
        }
      />
      <CountField
        label="Midweek attendance"
        value={values.midweekAttendance}
        disabled={disabled}
        onChange={(midweekAttendance) =>
          setValues((current) => ({ ...current, midweekAttendance }))
        }
      />

      <Text style={[styles.section, { color: palette.textMuted }]}>People &amp; growth</Text>
      <CountField
        label="First-time visitors"
        value={values.firstTimeVisitors}
        disabled={disabled}
        onChange={(firstTimeVisitors) =>
          setValues((current) => ({ ...current, firstTimeVisitors }))
        }
      />
      <CountField
        label="New converts"
        value={values.newConverts}
        disabled={disabled}
        onChange={(newConverts) =>
          setValues((current) => ({ ...current, newConverts }))
        }
      />
      <CountField
        label="Follow-up visits"
        value={values.followUpVisits}
        disabled={disabled}
        onChange={(followUpVisits) =>
          setValues((current) => ({ ...current, followUpVisits }))
        }
      />
      {hasUnitList ? (
        <View style={[styles.unitList, { backgroundColor: palette.bgSubtle, borderColor: palette.border }]}>
          <Text style={[styles.unitListTitle, { color: palette.textPrimary }]}>
            Service units active ({activeUnitIds.length})
          </Text>
          {serviceUnits!.map((unit) => {
            const checked = activeUnitIds.includes(unit.id);
            return (
              <Pressable
                key={unit.id}
                disabled={disabled}
                onPress={() => toggleUnit(unit.id)}
                style={[
                  styles.unitRow,
                  { borderColor: palette.border },
                  checked && [styles.unitRowActive, { backgroundColor: palette.goldSoft, borderColor: palette.gold }],
                ]}
              >
                <Ionicons
                  name={checked ? "checkbox" : "square-outline"}
                  size={20}
                  color={checked ? palette.gold : palette.textMuted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.unitName, { color: palette.textPrimary }]}>{unit.name}</Text>
                  <Text style={[styles.unitDirectorate, { color: palette.textMuted }]}>
                    {unit.directorateName}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <CountField
          label="Service units active"
          value={values.unitsActive}
          disabled={disabled}
          onChange={(unitsActive) =>
            setValues((current) => ({ ...current, unitsActive }))
          }
        />
      )}
      <CountField
        label="Outreach held"
        value={values.outreachHeld}
        disabled={disabled}
        onChange={(outreachHeld) =>
          setValues((current) => ({ ...current, outreachHeld }))
        }
      />

      <Text style={[styles.section, { color: palette.textMuted }]}>Notes &amp; plans</Text>
      <Field
        label="Pastoral issues"
        placeholder="Anything needing attention"
        value={values.pastoralIssues}
        onChangeText={(pastoralIssues) =>
          setValues((current) => ({ ...current, pastoralIssues }))
        }
        multiline
        maxLength={2000}
        editable={!locked && !loading}
      />
      <Field
        label="Prayer requests"
        placeholder="Requests to pray over"
        value={values.prayerRequests}
        onChangeText={(prayerRequests) =>
          setValues((current) => ({ ...current, prayerRequests }))
        }
        multiline
        maxLength={2000}
        editable={!locked && !loading}
      />
      <Field
        label="Next week's plans"
        placeholder="Programmes, visits, targets"
        value={values.nextWeekPlans}
        onChangeText={(nextWeekPlans) =>
          setValues((current) => ({ ...current, nextWeekPlans }))
        }
        multiline
        maxLength={2000}
        editable={!locked && !loading}
      />

      <Text style={[styles.section, { color: palette.textMuted }]}>Finance</Text>
      <MoneyField
        label="Tithe"
        value={values.tithe}
        disabled={disabled}
        onChange={(tithe) => setValues((current) => ({ ...current, tithe }))}
      />
      <MoneyField
        label="Offering"
        value={values.offering}
        disabled={disabled}
        onChange={(offering) =>
          setValues((current) => ({ ...current, offering }))
        }
      />
      <MoneyField
        label="Other"
        value={values.other}
        disabled={disabled}
        onChange={(other) => setValues((current) => ({ ...current, other }))}
      />

      <SurfaceCard style={styles.totals}>
        <Text style={[styles.totalsTitle, { color: palette.textPrimary }]}>This week</Text>
        <View style={styles.totalsRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.totalsLabel, { color: palette.textMuted }]}>Attendance</Text>
            <Text style={[styles.totalsValue, { color: palette.textPrimary }]}>
              {formatCount(attendanceTotal)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.totalsLabel, { color: palette.textMuted }]}>Income</Text>
            <Text style={[styles.totalsValue, { color: palette.textPrimary }]}>{formatMoney(financeTotal)}</Text>
          </View>
        </View>
      </SurfaceCard>

      {formError ? <InlineNotice message={formError} /> : null}
      {error ? <InlineNotice message={error} /> : null}

      {!locked ? (
        <PrimaryButton
          label={existingReport ? "Review update" : "Review report"}
          loading={loading}
          disabled={loading}
          onPress={requestConfirm}
        />
      ) : null}

      <BottomSheet visible={dateOpen} onClose={() => setDateOpen(false)}>
        <SheetHeader
          title="Service date"
          subtitle="Pick the day your branch met this week"
          onClose={() => setDateOpen(false)}
        />
        <View style={styles.dayRow}>
          {weekDays.map((day) => {
            const selected = day === values.serviceDate;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  setValues((current) => ({ ...current, serviceDate: day }));
                  setDateOpen(false);
                }}
                style={[
                  styles.dayChip,
                  { backgroundColor: palette.bgSurface, borderColor: palette.border },
                  selected && [styles.dayChipOn, { backgroundColor: palette.gold, borderColor: palette.gold }],
                ]}
              >
                <Text
                  style={[
                    styles.dayName,
                    { color: palette.textMuted },
                    selected && [styles.dayOnText, { color: palette.goldForeground }],
                  ]}
                >
                  {weekdayShort(day)}
                </Text>
                <Text
                  style={[
                    styles.dayNum,
                    { color: palette.textPrimary },
                    selected && [styles.dayOnText, { color: palette.goldForeground }],
                  ]}
                >
                  {dayNumber(day)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>

      <BottomSheet visible={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <SheetHeader
          title="Check this week"
          subtitle={branchName ?? "Your branch"}
          onClose={() => setConfirmOpen(false)}
        />
        <Text style={[styles.confirmMeta, { color: palette.textMuted }]}>
          {formatWeekEndingLabel(values.serviceDate) === weekEnding
            ? `Service date ${weekEnding}`
            : `${formatWeekEndingLabel(values.serviceDate)} · week ending ${weekEnding}`}
        </Text>
        {noService ? (
          <>
            <Text style={[styles.confirmMeta, { color: palette.textMuted }]}>
              No service — zeros will be sent.
            </Text>
            {values.noServiceNote.trim() ? (
              <Text style={[styles.confirmMeta, { color: palette.textMuted }]}>
                Reason: {values.noServiceNote.trim()}
              </Text>
            ) : null}
          </>
        ) : (
          <View style={styles.totalsRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.totalsLabel, { color: palette.textMuted }]}>Attendance</Text>
              <Text style={[styles.totalsValue, { color: palette.textPrimary }]}>
                {formatCount(attendanceTotal)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.totalsLabel, { color: palette.textMuted }]}>Income</Text>
              <Text style={[styles.totalsValue, { color: palette.textPrimary }]}>
                {formatMoney(financeTotal)}
              </Text>
            </View>
          </View>
        )}
        <PrimaryButton
          label={existingReport ? "Confirm update" : "Send report"}
          loading={loading}
          onPress={() => {
            const next = parsedValues();
            if (!next) return;
            void onSubmit(next);
          }}
        />
        <GhostButton label="Go back" onPress={() => setConfirmOpen(false)} />
      </BottomSheet>
    </View>
  );
}

function CountField({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Field
      label={label}
      keyboardType="number-pad"
      value={value}
      placeholder=""
      onChangeText={(next) => onChange(next.replace(/[^0-9]/g, ""))}
      editable={!disabled}
    />
  );
}

function MoneyField({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Field
      label={`${label} (₦)`}
      keyboardType="decimal-pad"
      value={value}
      placeholder=""
      onChangeText={(next) => onChange(formatAmount(next))}
      editable={!disabled}
    />
  );
}

const styles = StyleSheet.create({
  unitList: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  unitListTitle: {
    fontFamily: fonts.semibold,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  unitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  unitRowActive: {},
  unitName: {
    fontFamily: fonts.medium,
    fontSize: typography.body.fontSize,
    color: colors.textPrimary,
  },
  unitDirectorate: {
    fontFamily: fonts.regular,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
  form: {
    gap: spacing.sm,
  },
  section: {
    ...typography.overline,
    color: colors.textMuted,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  dateField: {
    minHeight: 64,
    backgroundColor: colors.bgSubtle,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  dateLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  dateValue: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
    marginTop: 2,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgSurface,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  checkboxOn: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  checkTitle: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  checkBody: {
    ...typography.footnote,
    color: colors.textMuted,
    marginTop: 2,
  },
  totals: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  totalsTitle: {
    ...typography.overline,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  totalsRow: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  totalsLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  totalsValue: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 26,
    color: colors.textPrimary,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.85,
  },
  dayRow: {
    flexDirection: "row",
    gap: 6,
    paddingBottom: spacing.md,
  },
  dayChip: {
    flex: 1,
    minHeight: 64,
    borderRadius: radius.md,
    backgroundColor: colors.bgSubtle,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  dayChipOn: {
    backgroundColor: colors.gold,
  },
  dayName: {
    ...typography.caption,
    color: colors.textMuted,
  },
  dayNum: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  dayOnText: {
    color: colors.goldForeground,
  },
  confirmMeta: {
    ...typography.footnote,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
});
