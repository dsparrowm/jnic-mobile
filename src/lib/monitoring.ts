import * as Sentry from "@sentry/react-native";

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
const sentryEnabled = Boolean(sentryDsn);

if (sentryEnabled) {
  Sentry.init({
    dsn: sentryDsn,
    sendDefaultPii: false,
    tracesSampleRate: 0.1,
  });
}

export function captureException(
  error: unknown,
  context?: Record<string, unknown>,
): void {
  if (!sentryEnabled) return;
  try {
    Sentry.withScope((scope) => {
      if (context) scope.setContext("details", context);
      Sentry.captureException(error);
    });
  } catch {
    // Reporting must never create a second crash.
  }
}
