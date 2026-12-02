import type { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "JNLOP",
  slug: "jnic-mobile",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "jnlop",
  userInterfaceStyle: "dark",
  backgroundColor: "#04081A",
  runtimeVersion: {
    policy: "appVersion",
  },
  updates: {
    url: "https://u.expo.dev/d18a0041-c623-41a7-b08a-186ba44831b2",
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: "org.jnic.jnlop",
  },
  android: {
    adaptiveIcon: {
      backgroundColor: "#0D1B3E",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    package: "org.jnic.jnlop",
    predictiveBackGestureEnabled: true,
    softwareKeyboardLayoutMode: "resize",
    blockedPermissions: [
      "android.permission.CAMERA",
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.RECORD_AUDIO",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
    ],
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
    "expo-system-ui",
    [
      "expo-notifications",
      {
        icon: "./assets/images/android-icon-monochrome.png",
        color: "#C9A050",
        defaultChannel: "default",
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission:
          "Allow JNLOP to access your photo library so you can choose a profile picture.",
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
    ...(process.env.SENTRY_ORG && process.env.SENTRY_PROJECT
      ? [
          [
            "@sentry/react-native",
            {
              organization: process.env.SENTRY_ORG,
              project: process.env.SENTRY_PROJECT,
              url: "https://sentry.io/",
            },
          ] as [string, { organization: string; project: string; url: string }],
        ]
      : []),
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
        resizeMode: "contain",
        imageWidth: 280,
        backgroundColor: "#0D1B3E",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    eas: {
      projectId: "d18a0041-c623-41a7-b08a-186ba44831b2",
    },
  },
  owner: "dsparrowms-team",
});
