import { useCallback, useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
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
import { GhostButton, PrimaryButton } from "@/src/components/ui";
import { InlineNotice, ScreenSkeleton } from "@/src/components/premium/states";
import { SurfaceCard } from "@/src/components/premium/screen";
import {
  WeeklyReportFields,
  type WeeklyFormValues,
} from "@/src/components/weekly/weekly-form";
import { WeeklyStackBar } from "@/src/components/weekly/stack-bar";
import { formatCount, formatMoney } from "@/src/lib/format";
import { useWeeklyOutbox } from "@/src/hooks/use-weekly-outbox";
import {
  clearWeeklyReportDraft,
  enqueueWeeklySubmission,
  loadWeeklyReportDraft,
  type WeeklyOutboxItem,
  type WeeklyReportDraft,
} from "@/src/lib/weekly-offline";
import { colors, fonts, layout, spacing, typography } from "@/src/theme/tokens";

export default function WeeklySubmitScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ weekOf?: string }>();
  const weekOf = params.weekOf || computeWeekOf(getTodayInLagos());
  const defaultServiceDate = useMemo(() => weekOf, [weekOf]);
  const [report, setReport] = useState<WeeklyReportRecord | null>(null);
  const [serviceUnits, setServiceUnits] = useState<ServiceUnitRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [initialDraft, setInitialDraft] = useState<WeeklyReportDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<WeeklyReportRecord | null>(null);
  const [queuedItem, setQueuedItem] = useState<WeeklyOutboxItem | null>(null);
  const outbox = useWeeklyOutbox(user?.id);

  const allowed = canSubmitWeekly(user);
  const branchName = report?.branch.name ?? user?.branchName ?? null;
  const currentOutboxItem = outbox.items.find((item) => item.weekOf === weekOf);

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
      setError(
        err instanceof ApiError ? err.message : "Could not load this report.",
      );
    } finally {
      setLoading(false);
    }
  }, [user?.branchId, weekOf]);

  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    void load();
  }, [allowed, load]);

  useEffect(() => {
    let cancelled = false;
    setDraftLoaded(false);
    if (!user?.id) {
      setInitialDraft(null);
      setDraftLoaded(true);
      return;
    }
    void loadWeeklyReportDraft(user.id, weekOf).then((draft) => {
      if (cancelled) return;
      setInitialDraft(draft);
      setDraftLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, weekOf]);

  async function onSubmit(values: WeeklyFormValues) {
    setSaving(true);
    setError(null);
    try {
      const payload = { ...values, currency: "NGN" as const };
      const saved = report
        ? await api.updateWeeklyReport(report.id, payload)
        : await api.createWeeklyReport(payload);
      if (user?.id) await clearWeeklyReportDraft(user.id, weekOf);
      await outbox.refresh();
      setQueuedItem(null);
      setReport(saved);
      setReceipt(saved);
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 0 &&
        user?.id &&
        user.branchId
      ) {
        const item = await enqueueWeeklySubmission({
          userId: user.id,
          branchId: user.branchId,
          reportId: report?.id ?? null,
          payload: { ...values, currency: "NGN" },
        });
        await outbox.refresh();
        setQueuedItem(item);
      } else {
        setError(
          err instanceof ApiError ? err.message : "Could not save this report.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function trySendingQueuedReport() {
    const result = await outbox.sync();
    await outbox.refresh();
    if (result?.synced) {
      setQueuedItem(null);
      setLoading(true);
      await load();
    }
  }

  const attendance = receipt?.attendance;
  const finance = receipt?.finance;
  const people =
    (attendance?.menCount ?? 0) +
    (attendance?.womenCount ?? 0) +
    (attendance?.youthCount ?? 0) +
    (attendance?.childrenCount ?? 0);
  const income =
    (finance?.tithe ?? 0) + (finance?.offering ?? 0) + (finance?.other ?? 0);
  const showLoading = loading || !draftLoaded;

  return (
    <View style={styles.root}>
      <WeeklyStackBar
        title={
          receipt
            ? "Report sent"
            : queuedItem
              ? "Saved offline"
              : report
                ? "Update report"
                : "Submit report"
        }
        subtitle={
          branchName
            ? `${branchName} · week ending ${formatWeekEndingLabel(weekOf)}`
            : formatWeekEndingLabel(weekOf)
        }
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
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
            {showLoading ? <ScreenSkeleton /> : null}

            {!showLoading && allowed && receipt ? (
              <SurfaceCard style={styles.receipt}>
                <Text style={styles.receiptKicker}>
                  {receipt.branch.name} · week ending {formatWeekEndingLabel(receipt.weekOf)}
                </Text>
                <Text style={styles.receiptTitle}>Report sent for review</Text>
                <View style={styles.receiptRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.totalsLabel}>Attendance</Text>
                    <Text style={styles.totalsValue}>{formatCount(people)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.totalsLabel}>Income</Text>
                    <Text style={styles.totalsValue}>{formatMoney(income, finance?.currency)}</Text>
                  </View>
                </View>
                <PrimaryButton
                  label="Back to Home"
                  onPress={() => {
                    router.replace("/");
                  }}
                />
              </SurfaceCard>
            ) : null}

            {!showLoading && allowed && !receipt && queuedItem ? (
              <SurfaceCard style={styles.receipt}>
                <Text style={styles.receiptKicker}>
                  Week ending {formatWeekEndingLabel(queuedItem.weekOf)}
                </Text>
                <Text style={styles.receiptTitle}>Saved on this device</Text>
                <Text style={styles.offlineCopy}>
                  Your report is stored offline and will send automatically when
                  the connection is stable. You can keep editing it before it
                  sends.
                </Text>
                {queuedItem.status === "failed" && queuedItem.lastError ? (
                  <InlineNotice message={queuedItem.lastError} />
                ) : null}
                <PrimaryButton
                  label={outbox.syncing ? "Trying…" : "Try sending now"}
                  loading={outbox.syncing}
                  onPress={() => void trySendingQueuedReport()}
                />
                <GhostButton
                  label="Keep editing"
                  onPress={() => setQueuedItem(null)}
                />
              </SurfaceCard>
            ) : null}

            {!showLoading && allowed && !receipt && !queuedItem ? (
              <>
                {currentOutboxItem ? (
                  <InlineNotice
                    tone={currentOutboxItem.status === "failed" ? "error" : "warning"}
                    message={
                      currentOutboxItem.status === "failed"
                        ? (currentOutboxItem.lastError ??
                          "A saved report could not be sent. Review it and try again.")
                        : "A copy of this report is saved on this device and will send automatically."
                    }
                  />
                ) : null}
                <WeeklyReportFields
                  key={`${user?.id ?? "signed-out"}:${weekOf}:${report?.id ?? "new"}`}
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
                  draftUserId={user?.id}
                  draftWeekOf={weekOf}
                  initialDraft={initialDraft}
                />
              </>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgBase,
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
    padding: spacing.md,
    gap: spacing.md,
  },
  receiptKicker: {
    ...typography.footnote,
    color: colors.textMuted,
  },
  receiptTitle: {
    ...typography.title3,
    color: colors.textPrimary,
  },
  offlineCopy: {
    ...typography.footnote,
    color: colors.textMuted,
  },
  receiptRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  totalsLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  totalsValue: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 28,
    color: colors.textPrimary,
    marginTop: 2,
  },
});
