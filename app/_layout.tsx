import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
  Fraunces_500Medium,
  Fraunces_600SemiBold,
} from "@expo-google-fonts/fraunces";
import { AuthProvider, useAuth } from "@/src/lib/session";
import { AppAlertHost } from "@/src/components/premium/app-alert";
import { AppErrorBoundary } from "@/src/components/premium/error-boundary";
import { WeeklyOutboxSync } from "@/src/components/weekly/outbox-sync";
import { PushRegistration } from "@/src/components/push-registration";
import { colors } from "@/src/theme/tokens";

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function PhonePreview({ children }: { children: React.ReactNode }) {
  if (Platform.OS !== "web") return <>{children}</>;
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.previewBackdrop,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: 390,
          height: 844,
          maxHeight: "100%",
          overflow: "hidden",
          borderRadius: 32,
          backgroundColor: colors.bgBase,
          borderWidth: 8,
          borderColor: colors.previewBorder,
        }}
      >
        {children}
      </View>
    </View>
  );
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [loading]);

  useEffect(() => {
    if (loading) return;
    const publicRoute = ["login", "forgot-password", "onboard", "reset-password"].includes(
      String(segments[0]),
    );
    if (!user && !publicRoute) {
      router.replace("/login");
    } else if (user && segments[0] === "login") {
      router.replace("/");
    }
  }, [user, loading, segments, router]);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.navy,
        }}
      >
        <StatusBar style="light" />
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    Fraunces_500Medium,
    Fraunces_600SemiBold,
  });
  const fontsReady = fontsLoaded || Boolean(fontError);

  if (!fontsReady) return null;

  return (
    <AppErrorBoundary>
      <AuthProvider>
        <StatusBar style="light" />
        <PhonePreview>
          <AuthGate>
            <WeeklyOutboxSync />
            <PushRegistration />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.bgBase },
                animation: "fade",
              }}
            >
              <Stack.Screen name="login" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen
                name="notifications"
                options={{ animation: "slide_from_right" }}
              />
              <Stack.Screen
                name="directorates/[id]"
                options={{ animation: "slide_from_right" }}
              />
              <Stack.Screen
                name="moves"
                options={{ animation: "slide_from_right" }}
              />
              <Stack.Screen
                name="cases"
                options={{ animation: "slide_from_right" }}
              />
              <Stack.Screen
                name="appraisals"
                options={{ animation: "slide_from_right" }}
              />
            </Stack>
            <AppAlertHost />
          </AuthGate>
        </PhonePreview>
      </AuthProvider>
    </AppErrorBoundary>
  );
}
