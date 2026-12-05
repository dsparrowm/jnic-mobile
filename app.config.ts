import type { ExpoConfig, ConfigContext } from "expo/config";

function onboardingWebHost(): string | null {
  const value = process.env.EXPO_PUBLIC_WEB_APP_URL?.trim();
  if (!value) return null;
  try {
    return new URL(value).hostname;
  } catch {
    return null;
  }
}

const webHost = onboardingWebHost();

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "JNLOP",
  slug: "jnic-mobile",
  version: "0.1.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "jnlop",
  userInterfaceStyle: "dark",
  runtimeVersion: {
    policy: "appVersion",
  },
  updates: {
    url: "https://u.expo.dev/d18a0041-c623-41a7-b08a-186ba44831b2",
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: "org.jnic.jnlop",
    ...(webHost ? { associatedDomains: [`applinks:${webHost}`] } : {}),
  },
  android: {
    adaptiveIcon: {
      backgroundColor: "#070D1F",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    package: "org.jnic.jnlop",
    predictiveBackGestureEnabled: true,
    softwareKeyboardLayoutMode: "resize",
    ...(webHost
      ? {
          intentFilters: [
            {
              action: "VIEW",
              autoVerify: true,
              data: [
                {
                  scheme: "https",
                  host: webHost,
                  pathPrefix: "/onboard",
                },
              ],
              category: ["BROWSABLE", "DEFAULT"],
            },
          ],
        }
      : {}),
  },
  androidStatusBar: {
    barStyle: "light-content",
    backgroundColor: "#070D1F",
  },
  web: {
    bundler: "metro",
    output: "static",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-dev-client",
    "expo-updates",
    [
      "expo-build-properties",
      {
        android: {
          buildArchs: ["arm64-v8a"],
        },
      },
    ],
    [
      "expo-splash-screen",
      {
        image: "./assets/images/splash-icon.png",
        imageWidth: 250,
        resizeMode: "contain",
        backgroundColor: "#070D1F",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiUrl:
      process.env.EXPO_PUBLIC_API_URL ?? "https://jnic-management.onrender.com",
    eas: {
      projectId: "d18a0041-c623-41a7-b08a-186ba44831b2",
    },
  },
  owner: "dsparrowms-team",
});
