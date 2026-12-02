import Ionicons from "@expo/vector-icons/Ionicons";
import * as Updates from "expo-updates";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { captureException } from "@/src/lib/monitoring";
import { colors, radius, spacing, typography } from "@/src/theme/tokens";

type Props = {
  children: React.ReactNode;
};

type State = {
  error: Error | null;
  restarting: boolean;
};

export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null, restarting: false };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    captureException(error, {
      componentStack: info.componentStack ?? "",
    });
  }

  private retry = () => {
    this.setState({ error: null });
  };

  private restart = async () => {
    this.setState({ restarting: true });
    try {
      if (Platform.OS === "web") {
        if (typeof window !== "undefined") window.location.reload();
        return;
      }
      if (Updates.isEnabled) {
        await Updates.reloadAsync();
        return;
      }
      this.setState({ error: null });
    } catch (err) {
      captureException(err, { action: "restart-after-error" });
      this.setState({ error: null });
    } finally {
      this.setState({ restarting: false });
    }
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <View style={styles.root}>
        <View style={styles.iconWrap}>
          <Ionicons name="warning-outline" size={28} color={colors.error} />
        </View>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.body}>
          JNLOP hit an unexpected error. You can try again, or restart the app
          if the problem continues.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          onPress={this.retry}
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          <Text style={styles.primaryText}>Try again</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Restart app"
          onPress={() => void this.restart()}
          disabled={this.state.restarting}
          style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
        >
          <Text style={styles.secondaryText}>
            {this.state.restarting ? "Restarting…" : "Restart app"}
          </Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bgBase,
    paddingHorizontal: spacing.lg,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.errorSoft,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.title2,
    color: colors.textPrimary,
    textAlign: "center",
  },
  body: {
    ...typography.callout,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.sm,
    maxWidth: 320,
  },
  primary: {
    minHeight: 48,
    minWidth: 180,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.gold,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  primaryText: {
    ...typography.bodyStrong,
    color: colors.goldForeground,
  },
  secondary: {
    minHeight: 48,
    minWidth: 180,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  secondaryText: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.82,
  },
});
