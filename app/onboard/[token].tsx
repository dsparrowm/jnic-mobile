import { useEffect, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { KeyboardAwareScrollView } from "@/src/components/ui";
import { Field, PrimaryButton } from "@/src/components/ui";
import { api, ApiError } from "@/src/lib/api";
import { useAuth } from "@/src/lib/session";
import { spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

function sanitizeToken(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return "";
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

export default function OnboardPasswordScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const params = useLocalSearchParams<{ token?: string }>();
  const token = sanitizeToken(params.token);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { adoptSession } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validating, setValidating] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("This invitation link is incomplete. Ask your administrator to resend it.");
      setValidating(false);
      return;
    }
    let active = true;
    api
      .validateOnboarding(token)
      .then((data) => {
        if (!active) return;
        setName(data.name);
        setEmail(data.email);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not verify this invitation link. Check your connection and try again.",
        );
      })
      .finally(() => {
        if (active) setValidating(false);
      });
    return () => {
      active = false;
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
      await adoptSession(session);
      router.replace("/");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not activate your account. Check your connection and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit =
    Boolean(email) && password.length >= 8 && confirmPassword.length >= 8 && !submitting;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.orbTop} />
      <View style={styles.orbMid} />
      <KeyboardAwareScrollView
        style={styles.flex}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandBlock}>
          <Image
            source={require("../../assets/images/jnic-logo-transparent.png")}
            accessibilityLabel="Jubilee Nation International Churches"
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.brand}>JNLOP</Text>
          <Text style={styles.subtitle}>Activate your account</Text>
        </View>

        {validating ? (
          <Text style={styles.info}>Checking your invitation…</Text>
        ) : !email ? (
          <View>
            <Text style={styles.title}>Invitation unavailable</Text>
            <Text style={styles.info}>
              {error ?? "This link is invalid or expired. Ask Administration or HR to resend your invitation."}
            </Text>
            <PrimaryButton label="Go to sign in" onPress={() => router.replace("/login")} />
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={styles.title}>Welcome, {name}</Text>
            <Text style={styles.info}>Create a password for {email}. You will be signed in immediately.</Text>

            <Field
              tone="onNavy"
              label="Password"
              secureTextEntry={!showPassword}
              autoComplete="new-password"
              textContentType="newPassword"
              placeholder="At least 8 characters"
              value={password}
              onChangeText={(next) => {
                setPassword(next);
                setError(null);
              }}
              returnKeyType="next"
            />
            <Field
              tone="onNavy"
              label="Confirm password"
              secureTextEntry={!showPassword}
              autoComplete="new-password"
              textContentType="newPassword"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChangeText={(next) => {
                setConfirmPassword(next);
                setError(null);
              }}
              onSubmitEditing={() => {
                if (canSubmit) void submit();
              }}
              returnKeyType="go"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPassword ? "Hide password" : "Show password"}
              hitSlop={8}
              style={styles.showPasswordRow}
              onPress={() => setShowPassword((value) => !value)}
            >
              <Text style={styles.showPasswordText}>
                {showPassword ? "Hide password" : "Show password"}
              </Text>
            </Pressable>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <PrimaryButton
              label="Set password & continue"
              onPress={() => void submit()}
              loading={submitting}
              disabled={!canSubmit}
            />
          </View>
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}

const createStyles = (palette: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: palette.navyDeep },
    flex: { flex: 1 },
    scroll: { flexGrow: 1, paddingHorizontal: spacing.lg },
    orbTop: {
      position: "absolute",
      top: -80,
      right: -40,
      width: 220,
      height: 220,
      borderRadius: 110,
      backgroundColor: palette.goldGlow,
    },
    orbMid: {
      position: "absolute",
      top: 120,
      left: -90,
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: palette.navyGlow,
    },
    brandBlock: { marginBottom: spacing.xl },
    logo: { width: 104, height: 80, marginBottom: spacing.md },
    brand: { ...typography.display, color: palette.textOnNavy },
    subtitle: { ...typography.title3, color: palette.gold, marginTop: spacing.xs },
    title: { ...typography.title2, color: palette.textOnNavy, marginBottom: spacing.sm },
    info: { ...typography.body, color: palette.textOnNavyMuted, marginBottom: spacing.lg },
    form: { width: "100%" },
    showPasswordRow: {
      alignSelf: "flex-end",
      marginTop: -spacing.sm,
      marginBottom: spacing.md,
    },
    showPasswordText: {
      ...typography.footnote,
      fontWeight: "600",
      color: palette.gold,
    },
    error: { ...typography.footnote, color: palette.errorOnNavy, marginBottom: spacing.md },
  });
