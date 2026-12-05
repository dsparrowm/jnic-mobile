import { useCallback, useEffect, useRef, useState } from "react";
import { KeyboardAwareScrollView } from "@/src/components/ui";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  api,
  type MyReportTemplate,
  type TemplateReportRecord,
} from "@/src/lib/api";
import { useAuth } from "@/src/lib/session";
import { friendlyFieldLabel, templateDueLabel, templatePurpose, templateRoute, templateTitle } from "@/src/lib/report-template-labels";
import { buildTemplatePrefill, hasTemplatePrefill } from "@/src/lib/report-prefill";
import { Field, GhostButton, PrimaryButton } from "@/src/components/ui";
import { BottomSheet } from "@/src/components/premium/bottom-sheet";
import { SheetHeader } from "@/src/components/premium/sheet-header";
import { EmptyPanel, InlineNotice, ScreenSkeleton } from "@/src/components/premium/states";
import { SectionHeader, SurfaceCard } from "@/src/components/premium/screen";
import { WeeklyStackBar } from "@/src/components/weekly/stack-bar";
import { fonts, radius, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


function periodKeyFor(cadence: MyReportTemplate["cadence"]): string {
  const now = new Date();
  const y = now.getFullYear();
  if (cadence === "WEEKLY") {
    const start = new Date(Date.UTC(y, 0, 1));
    const week = Math.ceil(
      (((now.getTime() - start.getTime()) / 86400000 + start.getUTCDay() + 1) /
        7),
    );
    return `${y}-W${String(week).padStart(2, "0")}`;
  }
  if (cadence === "MONTHLY") return `${y}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  if (cadence === "QUARTERLY") return `${y}-Q${Math.floor(now.getMonth() / 3) + 1}`;
  return String(y);
}


export default function DutiesScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ submit?: string }>();
  const insets = useSafeAreaInsets();
  const [templates, setTemplates] = useState<MyReportTemplate[]>([]);
  const [queue, setQueue] = useState<TemplateReportRecord[]>([]);
  const [mine, setMine] = useState<TemplateReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<MyReportTemplate | null>(null);
  const [scopeIdx, setScopeIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, true>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const autoOpened = useRef(false);

  const load = useCallback(async () => {
    try {
      const [t, q, m] = await Promise.all([
        api.listMyReportTemplates(),
        api.listTemplateReviewQueue(),
        api.listMyTemplateReports(),
      ]);
      setTemplates(t);
      setQueue(q);
      setMine(m);
    } catch {
      setError("Could not load directorate reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  function openSubmit(t: MyReportTemplate) {
    const periodKey = periodKeyFor(t.cadence);
    setSubmitting(t);
    setScopeIdx(0);
    setTouchedFields({});
    setAnswers(user ? buildTemplatePrefill(t, t.scopes[0], user, periodKey) : {});
    setFormError(null);
  }

  function chooseScope(index: number) {
    setScopeIdx(index);
    if (!submitting || !user) return;
    const prefill = buildTemplatePrefill(
      submitting,
      submitting.scopes[index],
      user,
      periodKeyFor(submitting.cadence),
    );
    setAnswers((current) => {
      const next = { ...current };
      for (const [key, value] of Object.entries(prefill)) {
        if (!touchedFields[key]) next[key] = value;
      }
      return next;
    });
  }

  useEffect(() => {
    if (loading || autoOpened.current || !params.submit) return;
    const target = templates.find((template) => template.id === params.submit);
    if (!target) return;
    autoOpened.current = true;
    openSubmit(target);
  }, [loading, params.submit, templates]);

  async function sendReport() {
    if (!submitting) return;
    const scope = submitting.scopes[scopeIdx];
    if (!scope) return;
    const missing = submitting.fields.filter((f) => !answers[f.key]?.trim());
    if (missing.length === submitting.fields.length) {
      setFormError("Fill at least one field before submitting.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await api.submitTemplateReport(submitting.id, {
        periodKey: periodKeyFor(submitting.cadence),
        scope: { serviceUnitId: scope.serviceUnitId, deskId: scope.deskId },
        data: answers,
      });
      setSubmitting(null);
      await load();
    } catch {
      setFormError("Could not submit. Check your entries and retry.");
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <View style={styles.root}>
      <WeeklyStackBar
        title="Directorate duties"
        subtitle="Reports for your desk, unit and directorate seats"
      />
      {loading ? (
        <ScreenSkeleton />
      ) : (
        <KeyboardAwareScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        >
          {error ? <InlineNotice message={error} /> : null}

          {queue.length > 0 ? (
            <>
              <SectionHeader title="Needs my review" meta={`${queue.length} waiting`} />
              {queue.map((r) => (
                <Pressable
                  key={r.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Review ${templateTitle(r.template)}`}
                  onPress={() => router.push(`/directorate-report/${r.id}` as never)}
                  style={({ pressed }) => [styles.pressCard, pressed && styles.pressed]}
                >
                  <SurfaceCard style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>
                          {templateTitle(r.template)}
                        </Text>
                        <Text style={styles.cardMeta}>
                          {r.template.directorate.name} · {r.periodKey}
                          {templateRoute(r.template) ? ` · ${templateRoute(r.template)}` : ""}
                          {r.serviceUnit
                            ? ` · ${r.serviceUnit.unitType.name}, ${r.serviceUnit.branch.name}`
                            : r.desk
                              ? ` · ${r.desk.name}`
                              : ""}
                        </Text>
                        <Text style={styles.scope}>
                          Submitted by {r.submittedBy?.name ?? "directorate member"}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
                    </View>
                    <View style={styles.reviewCta}>
                      <Text style={styles.reviewCtaText}>Review report</Text>
                      <Ionicons name="arrow-forward" size={15} color={palette.goldText} />
                    </View>
                  </SurfaceCard>
                </Pressable>
              ))}
            </>
          ) : null}

          <SectionHeader title="Due from me" />
          {templates.length === 0 ? (
            <EmptyPanel
              icon="clipboard-outline"
              title={
                user.directorate
                  ? `You are ${user.directorate.office
                      .toLowerCase()
                      .replace(/_/g, " ")} — ${user.directorate.directorateName}`
                  : "No directorate seat yet"
              }
              body={
                user.directorate
                  ? "This seat has no reports due right now. Unit coordinators file service-unit reports, desk heads file desk reports, and directors file directorate, council and annual reports."
                  : "Your service-unit, desk, directorate, council and annual reports will appear here once HQ seats you in a directorate. Your territorial (branch/zone/state) reports stay on the Weekly tab."
              }
            />
          ) : (
            templates.map((t) => (
              <SurfaceCard key={t.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{templateTitle(t)}</Text>
                    <Text style={styles.cardMeta}>
                      {t.directorate.name}{templateRoute(t) ? ` · ${templateRoute(t)}` : ""}
                    </Text>
                    <Text style={styles.dueText}>
                      {templateDueLabel(t)}{templatePurpose(t) ? ` · ${templatePurpose(t)}` : ""}
                    </Text>
                  </View>
                  <PrimaryButton
                    label="Submit"
                    onPress={() => openSubmit(t)}
                  />
                </View>
                {t.scopes.map((s) => (
                  <Text key={s.label} style={styles.scope}>
                    {s.label}
                  </Text>
                ))}
              </SurfaceCard>
            ))
          )}

          {mine.length > 0 ? (
            <>
              <SectionHeader title="My submissions" />
              {mine.map((r) => (
                <Pressable
                  key={r.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${templateTitle(r.template)} submission`}
                  onPress={() => router.push(`/directorate-report/${r.id}` as never)}
                  style={({ pressed }) => [styles.pressCard, pressed && styles.pressed]}
                >
                  <SurfaceCard style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>
                          {templateTitle(r.template)} — {r.periodKey}
                        </Text>
                        <Text style={styles.cardMeta}>
                          {r.template.directorate.name} · {r.status.replace(/_/g, " ").toLowerCase()}
                        </Text>
                        {r.status === "RETURNED" ? (
                          <Text style={styles.returnedText}>Correction requested — tap to fix and resubmit</Text>
                        ) : null}
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
                    </View>
                  </SurfaceCard>
                </Pressable>
              ))}
            </>
          ) : null}
        </KeyboardAwareScrollView>
      )}

      <BottomSheet
        visible={!!submitting}
        onClose={() => setSubmitting(null)}
        scrollable
      >
        {submitting ? (
          <View>
            <SheetHeader
              title={templateTitle(submitting)}
              subtitle={`${submitting.directorate.name} · ${periodKeyFor(
                submitting.cadence,
              )}${templateRoute(submitting) ? ` · ${templateRoute(submitting)}` : ""}`}
              onClose={() => setSubmitting(null)}
            />
            {hasTemplatePrefill(submitting) ? (
              <Text style={styles.prefillHint}>
                Identity, scope and period details are prefilled — edit them only if something is wrong.
              </Text>
            ) : null}
            {submitting.scopes.length > 1 ? (
              <View style={styles.scopePicker}>
                {submitting.scopes.map((s, i) => (
                  <Pressable
                    key={s.label}
                    onPress={() => chooseScope(i)}
                    style={[
                      styles.scopeChip,
                      i === scopeIdx && styles.scopeChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.scopeChipText,
                        i === scopeIdx && styles.scopeChipTextActive,
                      ]}
                    >
                      {s.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {submitting.fields.map((f) => (
              <Field
                key={f.key}
                label={friendlyFieldLabel(f.label)}
                value={answers[f.key] ?? ""}
                onChangeText={(text: string) => {
                  setTouchedFields((current) => ({ ...current, [f.key]: true }));
                  setAnswers((a) => ({ ...a, [f.key]: text }));
                }}
                keyboardType={f.type === "number" ? "numeric" : "default"}
                multiline={f.type === "textarea"}
              />
            ))}
            {formError ? <InlineNotice message={formError} /> : null}
            <PrimaryButton
              label={saving ? "Submitting…" : "Submit report"}
              onPress={() => void sendReport()}
              disabled={saving}
            />
            <GhostButton label="Cancel" onPress={() => setSubmitting(null)} />
          </View>
        ) : null}
      </BottomSheet>
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bgBase },
  content: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  card: { padding: spacing.md, gap: spacing.xs },
  pressCard: { borderRadius: radius.lg },
  pressed: { opacity: 0.86 },
  reviewCta: {
    marginTop: spacing.xs,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: palette.goldSoft,
  },
  reviewCtaText: { ...typography.caption, color: palette.goldText, fontFamily: fonts.semibold },
  returnedText: { ...typography.caption, color: palette.warning, fontFamily: fonts.medium },
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: typography.title3.fontSize,
    color: palette.textPrimary,
  },
  cardMeta: { ...typography.caption, color: palette.textMuted },
  dueText: { ...typography.caption, color: palette.goldText, marginTop: 3, lineHeight: 17 },
  scope: { ...typography.caption, color: palette.textMuted },
  dataRow: { ...typography.body, color: palette.textPrimary },
  dataKey: { fontFamily: fonts.medium, textTransform: "capitalize" },
  prefillHint: {
    ...typography.caption,
    color: palette.goldText,
    lineHeight: 17,
    marginBottom: spacing.sm,
  },
  scopePicker: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  scopeChip: {
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  scopeChipActive: { borderColor: palette.gold, backgroundColor: palette.goldSoft },
  scopeChipText: { ...typography.caption, color: palette.textMuted },
  scopeChipTextActive: { color: palette.gold },
});
