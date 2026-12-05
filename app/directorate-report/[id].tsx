import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  api,
  ApiError,
  type ReportTemplateField,
  type TemplateReportRecord,
} from "@/src/lib/api";
import { useAuth } from "@/src/lib/session";
import { friendlyFieldLabel, templateRoute, templateTitle } from "@/src/lib/report-template-labels";
import { Field, GhostButton, KeyboardAwareScrollView, PrimaryButton } from "@/src/components/ui";
import { BottomSheet } from "@/src/components/premium/bottom-sheet";
import { SheetHeader } from "@/src/components/premium/sheet-header";
import { StatusPill } from "@/src/components/premium/controls";
import { SectionHeader, SurfaceCard } from "@/src/components/premium/screen";
import { EmptyPanel, InlineNotice, ScreenSkeleton } from "@/src/components/premium/states";
import { WeeklyStackBar } from "@/src/components/weekly/stack-bar";
import { fonts, radius, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

function statusLabel(status: string): string {
  if (status === "SUBMITTED") return "Awaiting review";
  if (status === "RETURNED") return "Returned for correction";
  return status.replace(/_/g, " ").toLowerCase();
}

function statusTone(status: string): "success" | "warning" | "info" {
  if (status === "RETURNED") return "warning";
  if (status === "SUBMITTED") return "info";
  return "success";
}

function displayValue(value: unknown): string {
  if (value == null || value === "") return "—";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function fallbackFields(data: Record<string, unknown>): ReportTemplateField[] {
  return Object.keys(data)
    .filter((key) => !key.startsWith("_"))
    .map((key) => ({
      key,
      label: key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()),
      type: "textarea",
    }));
}

function scopeLine(report: TemplateReportRecord): string {
  if (report.serviceUnit) {
    return `${report.serviceUnit.unitType.name} · ${report.serviceUnit.branch.name}`;
  }
  if (report.desk) return report.desk.name;
  return report.template.directorate.name;
}

export default function DirectorateReportDetailScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [report, setReport] = useState<TemplateReportRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewAction, setReviewAction] = useState<"REVIEW" | "RETURN" | null>(null);
  const [note, setNote] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const next = await api.getTemplateReport(id);
      setReport(next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load this report.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const fields = useMemo(() => {
    if (!report) return [];
    const templateFields = report.template.fields ?? [];
    return templateFields.length > 0 ? templateFields : fallbackFields(report.data ?? {});
  }, [report]);

  useEffect(() => {
    if (!report?.canCorrect) return;
    const initial: Record<string, string> = {};
    for (const field of fields) {
      const value = report.data?.[field.key];
      initial[field.key] = value == null ? "" : String(value);
    }
    setAnswers(initial);
  }, [fields, report?.canCorrect, report?.data]);

  const latestReturn = useMemo(() => {
    const reviews = report?.reviews ?? [];
    return [...reviews].reverse().find((review) => review.action === "RETURNED") ?? null;
  }, [report?.reviews]);

  async function sendReview() {
    if (!report || !reviewAction) return;
    const trimmed = note.trim();
    if (reviewAction === "RETURN" && !trimmed) {
      setFormError("Explain what must be corrected.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const updated = await api.reviewTemplateReport(report.id, {
        action: reviewAction,
        note: trimmed || undefined,
      });
      setReport(updated);
      setReviewAction(null);
      setNote("");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Could not record the review.");
    } finally {
      setSaving(false);
    }
  }

  async function resubmit() {
    if (!report) return;
    if (!Object.values(answers).some((value) => value.trim())) {
      setFormError("Correct at least one field before resubmitting.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const updated = await api.resubmitTemplateReport(report.id, answers);
      setReport(updated);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Could not resubmit the report.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <WeeklyStackBar
        title={report ? templateTitle(report.template) : "Report"}
        subtitle={report ? `${report.template.directorate.name} · ${report.periodKey}` : "Directorate report"}
      />
      {loading ? (
        <ScreenSkeleton rows={4} />
      ) : error && !report ? (
        <EmptyPanel icon="document-text-outline" title="Report unavailable" body={error} />
      ) : !report ? null : (
        <>
          <KeyboardAwareScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + insets.bottom + (report.actionable || report.canCorrect ? 92 : 0) }]}
          >
            {error ? <InlineNotice message={error} /> : null}

            <SurfaceCard style={styles.hero}>
              <View style={styles.heroTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kicker}>{report.template.directorate.name}</Text>
                  <Text style={styles.title}>{templateTitle(report.template)}</Text>
                  <Text style={styles.meta}>{scopeLine(report)} · {report.periodKey}</Text>
                  {templateRoute(report.template) ? <Text style={styles.routeText}>{templateRoute(report.template)}</Text> : null}
                </View>
                <StatusPill label={statusLabel(report.status)} tone={statusTone(report.status)} />
              </View>
              <Text style={styles.meta}>
                Submitted by {report.submittedBy?.name ?? "directorate member"} · {new Date(report.createdAt).toLocaleDateString()}
              </Text>
            </SurfaceCard>

            {report.status === "RETURNED" && latestReturn ? (
              <SurfaceCard style={styles.returnCard}>
                <View style={styles.returnTitleRow}>
                  <Ionicons name="arrow-undo" size={17} color={palette.warning} />
                  <Text style={styles.returnTitle}>Correction requested</Text>
                </View>
                <Text style={styles.bodyText}>{latestReturn.note ?? "No correction note recorded."}</Text>
                <Text style={styles.meta}>Requested by {latestReturn.actor.name}</Text>
              </SurfaceCard>
            ) : null}

            <SectionHeader title={report.canCorrect ? "Correct report" : "Submitted answers"} />
            <SurfaceCard style={styles.card}>
              {report.canCorrect ? (
                <View style={styles.formFields}>
                  {fields.map((field) => (
                    <Field
                      key={field.key}
                      label={friendlyFieldLabel(field.label)}
                      value={answers[field.key] ?? ""}
                      onChangeText={(text: string) =>
                        setAnswers((current) => ({ ...current, [field.key]: text }))
                      }
                      keyboardType={field.type === "number" ? "numeric" : "default"}
                      multiline={field.type === "textarea"}
                    />
                  ))}
                </View>
              ) : fields.length === 0 ? (
                <Text style={styles.bodyText}>No answers recorded.</Text>
              ) : (
                fields.map((field, index) => (
                  <View key={field.key} style={[styles.answerRow, index > 0 && styles.answerDivider]}>
                    <Text style={styles.answerLabel}>{friendlyFieldLabel(field.label)}</Text>
                    <Text style={styles.answerValue}>{displayValue(report.data?.[field.key])}</Text>
                  </View>
                ))
              )}
            </SurfaceCard>

            <SectionHeader title="Review trail" />
            <SurfaceCard style={styles.card}>
              {(report.reviews ?? []).length === 0 ? (
                <Text style={styles.bodyText}>No review action yet.</Text>
              ) : (
                (report.reviews ?? []).map((review, index) => (
                  <View key={review.id} style={[styles.timelineRow, index > 0 && styles.answerDivider]}>
                    <View style={styles.timelineIcon}>
                      <Ionicons
                        name={review.action === "RETURNED" ? "arrow-undo" : review.action === "RESUBMITTED" ? "refresh" : "checkmark"}
                        size={14}
                        color={review.action === "RETURNED" ? palette.warning : palette.success}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.timelineTitle}>
                        {review.action === "RETURNED" ? "Returned for correction" : review.action === "RESUBMITTED" ? "Corrected and resubmitted" : "Reviewed"}
                      </Text>
                      <Text style={styles.meta}>
                        {review.actor.name} · {new Date(review.createdAt).toLocaleString()}
                      </Text>
                      {review.note ? <Text style={styles.bodyText}>{review.note}</Text> : null}
                    </View>
                  </View>
                ))
              )}
            </SurfaceCard>

            {formError && !reviewAction ? <InlineNotice message={formError} /> : null}
          </KeyboardAwareScrollView>

          {report.actionable || report.canCorrect ? (
            <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm }]}>
              {report.actionable ? (
                <View style={styles.footerRow}>
                  <View style={{ flex: 1 }}>
                    <GhostButton label="Return" onPress={() => { setReviewAction("RETURN"); setNote(""); setFormError(null); }} />
                  </View>
                  <View style={{ flex: 1.4 }}>
                    <PrimaryButton label="Mark reviewed" onPress={() => { setReviewAction("REVIEW"); setNote(""); setFormError(null); }} />
                  </View>
                </View>
              ) : null}
              {report.canCorrect ? (
                <PrimaryButton
                  label={saving ? "Resubmitting…" : "Resubmit corrected report"}
                  loading={saving}
                  onPress={() => void resubmit()}
                />
              ) : null}
            </View>
          ) : null}
        </>
      )}

      <BottomSheet visible={!!reviewAction} onClose={() => setReviewAction(null)}>
        {reviewAction ? (
          <View>
            <SheetHeader
              title={reviewAction === "RETURN" ? "Return for correction" : "Mark reviewed"}
              subtitle={reviewAction === "RETURN" ? "The submitter will be asked to correct and resubmit" : "Add an optional review note"}
              onClose={() => setReviewAction(null)}
            />
            <Field
              label={reviewAction === "RETURN" ? "Correction needed" : "Review note"}
              value={note}
              onChangeText={(text) => {
                setNote(text);
                if (formError) setFormError(null);
              }}
              multiline
              placeholder={reviewAction === "RETURN" ? "Explain exactly what must be corrected" : "Optional note to the submitter"}
            />
            {formError ? <InlineNotice message={formError} /> : null}
            <PrimaryButton
              label={saving ? "Saving…" : reviewAction === "RETURN" ? "Return report" : "Confirm review"}
              loading={saving}
              onPress={() => void sendReview()}
            />
            <GhostButton label="Cancel" onPress={() => setReviewAction(null)} />
          </View>
        ) : null}
      </BottomSheet>
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bgBase },
  content: { paddingHorizontal: spacing.lg, gap: spacing.md },
  hero: { padding: spacing.lg, gap: spacing.sm },
  heroTop: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  kicker: {
    ...typography.caption,
    color: palette.goldText,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  title: { ...typography.title2, color: palette.textPrimary },
  meta: { ...typography.footnote, color: palette.textMuted, lineHeight: 18 },
  routeText: { ...typography.caption, color: palette.goldText, fontFamily: fonts.medium, marginTop: 2 },
  card: { padding: spacing.md },
  returnCard: {
    padding: spacing.md,
    gap: spacing.xs,
    borderColor: palette.warning,
  },
  returnTitleRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  returnTitle: { ...typography.bodyStrong, color: palette.warning },
  bodyText: { ...typography.body, color: palette.textPrimary, lineHeight: 21 },
  formFields: { gap: spacing.sm },
  answerRow: { paddingVertical: spacing.xs, gap: 3 },
  answerDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.borderSubtle },
  answerLabel: {
    ...typography.caption,
    color: palette.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  answerValue: { ...typography.body, color: palette.textPrimary, lineHeight: 21 },
  timelineRow: { flexDirection: "row", gap: spacing.sm, paddingVertical: spacing.xs },
  timelineIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.bgSubtle,
  },
  timelineTitle: { ...typography.bodyStrong, color: palette.textPrimary },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: palette.bgBase,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.borderSubtle,
  },
  footerRow: { flexDirection: "row", gap: spacing.sm },
  pressed: { opacity: 0.86 },
});
