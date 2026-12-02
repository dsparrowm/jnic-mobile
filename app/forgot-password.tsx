import { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, ApiError } from "@/src/lib/api";
import { Field, GhostButton, PrimaryButton } from "@/src/components/ui";
import { colors, spacing, typography } from "@/src/theme/tokens";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.forgotPassword(email.trim().toLowerCase());
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send the reset email.");
    } finally {
      setSubmitting(false);
    }
  }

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
          source={require("../assets/images/jnic-logo-transparent.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.brand}>JNLOP</Text>
        {sent ? (
          <>
            <Text style={styles.title}>Check your email</Text>
            <Text style={styles.subtitle}>
              If an account exists for {email.trim()}, we sent a secure password reset link. It expires in 2 hours.
            </Text>
            <PrimaryButton label="Back to sign in" onPress={() => router.replace("/login")} />
          </>
        ) : (
          <View style={styles.form}>
            <Text style={styles.title}>Reset your password</Text>
            <Text style={styles.subtitle}>
              Enter your account email and we will send a secure reset link.
            </Text>
            <Field
              tone="onNavy"
              label="Email"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              placeholder="you@jnic.org"
              value={email}
              onChangeText={setEmail}
              onSubmitEditing={() => void submit()}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <PrimaryButton
              label="Send reset link"
              loading={submitting}
              disabled={submitting || email.trim().length < 5}
              onPress={() => void submit()}
            />
            <GhostButton label="Back to sign in" onPress={() => router.back()} />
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
  error: { ...typography.footnote, color: colors.error },
});
