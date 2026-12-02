import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, ApiError } from "@/src/lib/api";
import { useAuth } from "@/src/lib/session";
import { Field, GhostButton, PrimaryButton } from "@/src/components/ui";
import { colors, spacing, typography } from "@/src/theme/tokens";

export function PasswordSetupScreen({
  token,
  mode,
}: {
  token: string;
  mode: "onboard" | "reset";
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { acceptSession } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [validating, setValidating] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .validateOnboarding(token)
      .then((data) => {
        if (cancelled) return;
        setName(data.name);
        setEmail(data.email);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not validate this secure link.",
        );
      })
      .finally(() => {
        if (!cancelled) setValidating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function submit() {
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const session = await api.completeOnboarding(token, password);
      await acceptSession(session);
      router.replace("/");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not save your password. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const invalidLink = !validating && !email;
  const title =
    mode === "reset" ? "Choose a new password" : `Welcome${name ? `, ${name}` : ""}`;
  const subtitle =
    mode === "reset"
      ? "Enter a new password for your JNLOP account. Existing sessions will be signed out."
      : "Create a password to activate your JNLOP pastor account.";

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Image
          source={require("../../assets/images/jnic-logo-transparent.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.brand}>JNLOP</Text>
        {validating ? (
          <Text style={styles.subtitle}>Checking your secure link…</Text>
        ) : invalidLink ? (
          <>
            <Text style={styles.title}>Link unavailable</Text>
            <Text style={styles.subtitle}>
              {error ?? "This secure link is invalid or has expired."}
            </Text>
            <GhostButton label="Back to sign in" onPress={() => router.replace("/login")} />
          </>
        ) : (
          <View style={styles.form}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            <Text style={styles.account}>Account: {email}</Text>
            <Field
              tone="onNavy"
              label="New password"
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              placeholder="At least 8 characters"
              value={password}
              onChangeText={setPassword}
            />
            <Field
              tone="onNavy"
              label="Confirm password"
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              onSubmitEditing={() => void submit()}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <PrimaryButton
              label="Save password & continue"
              loading={submitting}
              disabled={submitting || password.length < 8}
              onPress={() => void submit()}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.navyDeep },
  scroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: spacing.lg },
  logo: { width: 104, height: 80, marginBottom: spacing.md },
  brand: { ...typography.display, color: colors.textOnNavy, marginBottom: spacing.xl },
  form: { gap: spacing.md },
  title: { ...typography.title2, color: colors.textOnNavy },
  subtitle: { ...typography.footnote, color: colors.textOnNavyMuted, marginBottom: spacing.md },
  account: { ...typography.caption, color: colors.gold },
  error: { ...typography.footnote, color: colors.error },
});
