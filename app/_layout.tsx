import { Redirect, Stack, usePathname, useRootNavigationState, useRouter, useSegments} from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useURL } from "expo-linking";
import { useEffect } from "react";
import { ActivityIndicator, Image, Platform, View } from "react-native";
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
import { ThemeProvider, useTheme } from "@/src/theme/theme-context";
import { canAccessRoute } from "@/src/lib/auth";

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function PhonePreview({ children }: { children: React.ReactNode }) {
  const { palette } = useTheme();
  if (Platform.OS !== "web") return <>{children}</>;
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: palette.previewBackdrop,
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
          backgroundColor: palette.bgBase,
          borderWidth: 8,
          borderColor: palette.previewBorder,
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
  const pathname = usePathname();
  const incomingUrl = useURL();
  const { palette } = useTheme();
  const navigationState = useRootNavigationState();
  const navigationReady = Boolean(navigationState?.key);

  useEffect(() => {
    if (loading || !navigationReady) return;
    const inAuthGroup = segments[0] === "login";
    const inOnboarding =
      segments[0] === "onboard" ||
      pathname.startsWith("/onboard/") ||
      Boolean(incomingUrl?.includes("/onboard/"));
    if (!user && !inAuthGroup && !inOnboarding) {
      router.replace("/login");
    } else if (user && inAuthGroup) {
      router.replace("/");
    }
  }, [user, loading, navigationReady, segments, pathname, incomingUrl, router]);

  if (loading || !navigationReady) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: palette.brandBoot,
        }}
      >
        <StatusBar style="light" />
        <Image
          source={require("../assets/images/splash-icon.png")}
          accessibilityLabel="Jubilee Nation Leadership and Operations"
          resizeMode="contain"
          style={{ width: 250, height: 200 }}
        />
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            right: 0,
            bottom: 136,
            left: 0,
            alignItems: "center",
          }}
        >
          <ActivityIndicator color={palette.gold} size="small" />
        </View>
      </View>
    );
  }

  if (user && !canAccessRoute(user, pathname)) {
    return <Redirect href="/" />;
  }

  return <>{children}</>;
}

function RootStack() {
  const { palette } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.bgBase },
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
  );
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

  useEffect(() => {
    if (fontsReady) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsReady]);

  if (!fontsReady) return null;

  return (
    <ThemeProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <PhonePreview>
          <AuthGate>
            <RootStack />
            <AppAlertHost />
          </AuthGate>
        </PhonePreview>
      </AuthProvider>
    </ThemeProvider>
  );
}
