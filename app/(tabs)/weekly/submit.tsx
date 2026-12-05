import { useCallback, useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "@/src/components/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  computeWeekOf,
  formatWeekEndingLabel,
  getTodayInLagos,
  type WeeklyReportRecord,
} from "@repo/types";
import { api, ApiError, type ServiceUnitRecord } from "@/src/lib/api";
import { canSubmitWeekly } from "@/src/lib/auth";
import { useAuth } from "@/src/lib/session";
import Ionicons from "@expo/vector-icons/Ionicons";
import { PrimaryButton } from "@/src/components/ui";
import { InlineNotice, ScreenSkeleton } from "@/src/components/premium/states";
import { SurfaceCard } from "@/src/components/premium/screen";
import { FieldKpiGrid } from "@/src/components/field-clarity";
import { WeeklyReportFields, type WeeklyFormValues } from "@/src/components/weekly/weekly-form";
import { WeeklyStackBar } from "@/src/components/weekly/stack-bar";
import { formatCount, formatMoney } from "@/src/lib/format";
import { useThemedStyles } from "@/src/theme/theme-context";
import { fonts, layout, spacing, typography, type ThemeColors } from "@/src/theme/tokens";

export default function WeeklySubmitScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const params = useLocalSearchParams<{ weekOf?: string }>();
  const weekOf = params.weekOf || computeWeekOf(getTodayInLagos());
  const defaultServiceDate = useMemo(() => weekOf, [weekOf]);
  const [report, setReport] = useState<WeeklyReportRecord | null>(null);
  const [serviceUnits, setServiceUnits] = useState<ServiceUnitRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<WeeklyReportRecord | null>(null);

  const allowed = canSubmitWeekly(user);
  const branchName = report?.branch.name ?? user?.branchName ?? null;

  const load = useCallback(async () => {
    setError(null);
    try {
      const response = await api.listWeeklyReports({ weekOf, perPage: 1 });
      setReport(response.items[0] ?? null);
      if (user?.branchId) {
        api
          .listServiceUnits(user.branchId)
          .then(setServiceUnits)
          .catch(() => {});
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load this report.");
    } finally {
      setLoading(false);
    }
  }, [weekOf]);

  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    void load();
  }, [allowed, load]);

  async function onSubmit(values: WeeklyFormValues) {
    setSaving(true);
    setError(null);
    try {
      const payload = { ...values, currency: "NGN" as const };
      const saved = report
        ? await api.updateWeeklyReport(report.id, payload)
        : await api.createWeeklyReport(payload);
      setReport(saved);
      setReceipt(saved);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save this report.");
    } finally {
      setSaving(false);
    }
  }

  const attendance = receipt?.attendance;
  const finance = receipt?.finance;
  const people =
    (attendance?.adultCount ?? 0) +
    (attendance?.teenageCount ?? 0) +
    (attendance?.childrenCount ?? 0) +
    (attendance?.menCount ?? 0) +
    (attendance?.womenCount ?? 0) +
    (attendance?.youthCount ?? 0);
  const income =
    (finance?.tithe ?? 0) + (finance?.offering ?? 0) + (finance?.other ?? 0);

  return (
    <View style={[styles.root, { backgroundColor: palette.bgBase }]}>
      <WeeklyStackBar
        title={receipt ? "Report Receipt" : report ? "Update Weekly Report" : "Submit Weekly Report"}
        subtitle={
          branchName
            ? `${branchName} · Week ending ${formatWeekEndingLabel(weekOf)}`
            : formatWeekEndingLabel(weekOf)
        }
        rightBadge={{
          label: receipt ? "Sent" : "Draft",
          tone: receipt ? "ok" : "gold",
        }}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <KeyboardAwareScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: spacing.xxl + insets.bottom },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.sheet}>
            {!allowed ? (
              <InlineNotice message="Your account is not assigned a branch for weekly submit." />
            ) : null}
            {loading ? <ScreenSkeleton /> : null}
            {!loading && allowed && receipt ? (
              <SurfaceCard style={styles.receipt}>
                <View style={[styles.receiptIcon, { backgroundColor: palette.successSoft }]}>
                  <Ionicons name="checkmark" size={26} color={palette.success} />
                </View>
                <Text style={[styles.receiptTitle, { color: palette.textPrimary }]}>
                  Report Sent for Review
                </Text>
                <Text style={[styles.receiptKicker, { color: palette.textMuted }]}>
                  {receipt.branch.name} · Week ending {formatWeekEndingLabel(receipt.weekOf)}
                </Text>
                <FieldKpiGrid
                  style={{ width: "100%" }}
                  items={[
                    { value: formatCount(people), label: "Attendance" },
                    { value: formatMoney(income, finance?.currency), label: "Total Income" },
                    { value: "Submitted", label: "Status", tone: "up" },
                  ]}
                />
                <View style={{ width: "100%" }}>
                  <PrimaryButton
                    label="Back to Home"
                    onPress={() => {
                      router.replace("/");
                    }}
                  />
                </View>
              </SurfaceCard>
            ) : null}
            {!loading && allowed && !receipt ? (
              <WeeklyReportFields
                existingReport={report}
                defaultServiceDate={defaultServiceDate}
                branchName={branchName}
                serviceUnits={serviceUnits.map((u) => ({
                  id: u.id,
                  name: u.unitType.name,
                  directorateName: u.directorate.name,
                }))}
                loading={saving}
                error={error}
                onSubmit={onSubmit}
              />
            ) : null}
          </View>
        </KeyboardAwareScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.bgBase,
  },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
  },
  sheet: {
    paddingHorizontal: layout.screenPad,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  receipt: {
    padding: 20,
    gap: spacing.md,
    alignItems: "center",
  },
  receiptIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  receiptKicker: {
    ...typography.footnote,
    color: palette.textMuted,
    textAlign: "center",
  },
  receiptTitle: {
    ...typography.title2,
    color: palette.textPrimary,
    textAlign: "center",
  },
  receiptRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  totalsLabel: {
    ...typography.caption,
    color: palette.textMuted,
  },
  totalsValue: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 28,
    color: palette.textPrimary,
    marginTop: 2,
  },
});
