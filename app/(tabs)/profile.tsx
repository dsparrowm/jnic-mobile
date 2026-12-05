import { useCallback, useEffect, useState } from "react";
import { KeyboardAwareScrollView } from "@/src/components/ui";
import { StyleSheet, Switch, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Constants from "expo-constants";
import { FieldTopBar } from "@/src/components/field-clarity";
import { ProfileHero } from "@/src/components/profile/profile-hero";
import {
  ProfileInfoRow,
  ProfileLinkRow,
  ProfileSection,
} from "@/src/components/profile/profile-section";
import { ScreenErrorState, ScreenSkeleton } from "@/src/components/premium/states";
import { showAppAlert } from "@/src/components/premium/app-alert";
import { api, ApiError, type UserRecord } from "@/src/lib/api";
import { buildAssignmentView } from "@/src/lib/assignment";
import { canAccessPeople, canAccessSummaries, isAdmin, isHqUser } from "@/src/lib/auth";
import { formatMemberSince, formatRole } from "@/src/lib/format";
import { useProfilePicture } from "@/src/hooks/use-profile-picture";
import { useAuth } from "@/src/lib/session";
import { useTheme, useThemedStyles } from "@/src/theme/theme-context";
import { fonts, layout, spacing, typography, type ThemeColors } from "@/src/theme/tokens";

export default function ProfileScreen() {
  const { styles } = useThemedStyles(createStyles);
  const { user, signOut, refreshUser } = useAuth();
  const { isDark, toggleMode, palette } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadProfile = useCallback(async () => {
    setError(null);
    try {
      const me = await api.getMe();
      setProfile(me);
      await refreshUser();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not load your profile.",
      );
    } finally {
      setLoading(false);
    }
  }, [refreshUser]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const { uploading, previewUri, pickAndUpload } = useProfilePicture(loadProfile);

  async function onLogout() {
    const confirmed = await showAppAlert(
      "Sign out of JNLOP?",
      "You will need your email and password to sign back in.",
      { confirmLabel: "Sign out", cancelLabel: "Cancel", destructive: true },
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      await signOut();
      router.replace("/login");
    } finally {
      setBusy(false);
    }
  }

  const assignment = buildAssignmentView(profile ?? user);
  const appVersion = Constants.expoConfig?.version ?? "0.1.0";

  const shortcuts = [
    {
      label: "Notifications",
      onPress: () => router.push("/notifications" as never),
    },
    {
      label: "Weekly reports",
      onPress: () => router.navigate("/weekly" as never),
    },
    ...(!isAdmin(user) && !isHqUser(user)
      ? [
          {
            label: "Library",
            onPress: () => router.navigate("/library" as never),
          },
        ]
      : []),
    ...(canAccessPeople(user)
      ? [
          {
            label: "People",
            onPress: () => router.navigate("/pastors" as never),
          },
        ]
      : []),
    ...(canAccessSummaries(user)
      ? [
          {
            label: "Monthly reports",
            onPress: () => router.navigate("/summaries" as never),
          },
        ]
      : []),
  ];

  return (
    <View style={[styles.root, { backgroundColor: palette.bgBase }]}>
      <FieldTopBar
        title="Profile"
        subtitle={`${formatRole(profile?.role ?? user?.role ?? "BRANCH_PASTOR")} · JNLOP v${appVersion}`}
        crest={(user?.name ?? "JN").slice(0, 2).toUpperCase()}
        avatarUrl={previewUri ?? profile?.profilePicUrl ?? user?.profilePicUrl}
        onNotifications={() => router.push("/notifications" as never)}
      />
      <KeyboardAwareScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: spacing.xxl + insets.bottom },
        ]}
      >
        <ProfileHero
          user={user}
          title={assignment.title}
          meta={assignment.meta}
          topInset={0}
          imageUri={previewUri ?? profile?.profilePicUrl ?? user?.profilePicUrl}
          uploading={uploading}
          onPhotoPress={() => void pickAndUpload()}
        />
        {loading && !profile ? <ScreenSkeleton /> : null}
        {error && !profile ? (
          <ScreenErrorState message={error} onRetry={() => void loadProfile()} />
        ) : null}

        {profile ? (
          <View style={styles.body}>
            <ProfileSection title="Appearance & Field Sync">
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.switchTitle,
                      { color: palette.textPrimary },
                    ]}
                  >
                    Dark Theme
                  </Text>
                  <Text
                    style={[styles.switchSub, { color: palette.textMuted }]}
                  >
                    {isDark ? "Native Dark" : "Daylight Field (Light)"}
                  </Text>
                </View>
                <Switch
                  value={isDark}
                  onValueChange={toggleMode}
                  trackColor={{
                    false: palette.bgSubtleStrong,
                    true: palette.navy,
                  }}
                  thumbColor={isDark ? palette.gold : "#FFFFFF"}
                />
              </View>
            </ProfileSection>

            <ProfileSection title="Official Seats Assigned">
              <View style={styles.assignmentBody}>
                <ProfileInfoRow
                  label="Territorial Office"
                  value={formatRole(profile.role)}
                />
                <ProfileInfoRow
                  label="Territory Scope"
                  value={[assignment.title, assignment.meta]
                    .filter(Boolean)
                    .join(" — ") || "Directorate-only account"}
                  last={!user?.directorate?.directorateName && !assignment.footnote}
                />
                {user?.directorate?.directorateName ? (
                  <ProfileInfoRow
                    label="Directorate Seat"
                    value={user.directorate.directorateName}
                    last={!assignment.footnote}
                  />
                ) : null}
                {assignment.footnote ? (
                  <Text style={[styles.assignmentFootnote, { color: palette.textMuted }]}>
                    {assignment.footnote}
                  </Text>
                ) : null}
              </View>
            </ProfileSection>

            <ProfileSection title="Account">
              <ProfileInfoRow label="Email" value={profile.email} />
              {profile.phone ? (
                <ProfileInfoRow label="Phone" value={profile.phone} />
              ) : null}
              <ProfileInfoRow
                label="Member since"
                value={formatMemberSince(profile.createdAt)}
                last
              />
            </ProfileSection>

            <ProfileSection title="App">
              {shortcuts.map((item, index) => (
                <ProfileLinkRow
                  key={item.label}
                  label={item.label}
                  onPress={item.onPress}
                  last={index === shortcuts.length - 1}
                />
              ))}
            </ProfileSection>

            <ProfileSection title="Session">
              <ProfileLinkRow
                label={busy ? "Signing out…" : "Sign out"}
                onPress={() => void onLogout()}
                destructive
                last
              />
            </ProfileSection>

            <Text style={[styles.footer, { color: palette.textMuted }]}>JNLOP · v{appVersion}</Text>
          </View>
        ) : null}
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
  content: {
    flexGrow: 1,
  },
  body: {
    paddingHorizontal: layout.screenPad,
    gap: spacing.lg,
  },
  assignmentBody: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: spacing.sm,
  },
  switchTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  switchSub: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    marginTop: 2,
  },
  assignmentFootnote: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: spacing.xs,
  },
  footer: {
    ...typography.caption,
    color: palette.textMuted,
    textAlign: "center",
    marginTop: spacing.sm,
  },
});
