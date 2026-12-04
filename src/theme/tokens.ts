/** JNIC brand tokens — Field Clarity mobile-native scale.
 * Daylight-first Alabaster ground (#F4F6FA) with authoritative JNIC Navy (#0E2148)
 * top chrome, Brass Seal gold (#B38326) accent, and first-class Native Dark palette. */

export const lightColors = {
  bgBase: "#F4F6FA",
  bgSurface: "#FFFFFF",
  bgSubtle: "#ECEFF6",
  bgSubtleStrong: "#E2E7F2",
  navy: "#0E2148",
  navyDeep: "#091633",
  navyMuted: "#E8EEF9",
  textPrimary: "#0E1B33",
  textMuted: "#4A5875",
  textSubtle: "#6D7A96",
  textOnNavy: "#F7F9FD",
  textOnNavyMuted: "rgba(247, 249, 253, 0.72)",
  gold: "#B38326",
  /** Gold darkened for crisp 4.5:1+ contrast on daylight surfaces. */
  goldText: "#8A6214",
  goldHover: "#9B701D",
  goldSoft: "#FBF4E4",
  goldGlow: "rgba(179, 131, 38, 0.10)",
  goldBorder: "rgba(179, 131, 38, 0.34)",
  goldForeground: "#FFFFFF",
  border: "#DCE2EE",
  borderSubtle: "#EAEFF7",
  success: "#137333",
  successSoft: "#E6F4EA",
  warning: "#9A5B00",
  warningSoft: "#FEF3C7",
  error: "#B3261E",
  errorSoft: "#FCE8E6",
  errorOnNavy: "#FCA5A5",
  info: "#1A56DB",
  infoSoft: "#E8F0FE",
  navBg: "#FFFFFF",
  navPill: "#E8EEF9",
  navActive: "#0E2148",
  navInactive: "#5C6B8A",
  fabBg: "#0E2148",
  fabText: "#FFFFFF",
  barTrack: "#ECEFF6",
  barFill: "#8CA2CC",
  barLatest: "#B38326",
  overlay: "rgba(9, 22, 51, 0.48)",
  overlayHeavy: "rgba(9, 22, 51, 0.65)",
  navyGlow: "rgba(14, 33, 72, 0.90)",
  whiteGlow: "rgba(14, 27, 51, 0.04)",
  /** Fixed boot/splash ground; intentionally constant across light and dark themes. */
  brandBoot: "#070D1F",
  previewBackdrop: "#0E1320",
  previewBorder: "#1C253B",
} as const;

export const darkColors: Record<keyof typeof lightColors, string> = {
  bgBase: "#0B1120",
  bgSurface: "#131C31",
  bgSubtle: "#1A2642",
  bgSubtleStrong: "#223154",
  navy: "#16284F",
  navyDeep: "#0B1630",
  navyMuted: "rgba(147, 197, 253, 0.14)",
  textPrimary: "#EEF2FA",
  textMuted: "#9CAAD0",
  textSubtle: "#7A89AE",
  textOnNavy: "#F4F7FC",
  textOnNavyMuted: "rgba(244, 247, 252, 0.68)",
  gold: "#D4A84F",
  goldText: "#E5C172",
  goldHover: "#C2953C",
  goldSoft: "rgba(212, 168, 79, 0.15)",
  goldGlow: "rgba(212, 168, 79, 0.10)",
  goldBorder: "rgba(212, 168, 79, 0.35)",
  goldForeground: "#0A1020",
  border: "#263556",
  borderSubtle: "#1D2945",
  success: "#6DD58C",
  successSoft: "rgba(74, 222, 128, 0.14)",
  warning: "#FCD34D",
  warningSoft: "rgba(245, 158, 11, 0.18)",
  error: "#F2B8B5",
  errorSoft: "rgba(220, 38, 38, 0.20)",
  errorOnNavy: "#FCA5A5",
  info: "#93C5FD",
  infoSoft: "rgba(59, 130, 246, 0.18)",
  navBg: "#111A2E",
  navPill: "rgba(212, 168, 79, 0.18)",
  navActive: "#E5C172",
  navInactive: "#7E8DB0",
  fabBg: "#D4A84F",
  fabText: "#0A1020",
  barTrack: "#1A2642",
  barFill: "#647DA8",
  barLatest: "#D4A84F",
  overlay: "rgba(4, 8, 20, 0.68)",
  overlayHeavy: "rgba(4, 8, 20, 0.78)",
  navyGlow: "rgba(22, 40, 79, 0.90)",
  whiteGlow: "rgba(238, 242, 250, 0.06)",
  brandBoot: "#070D1F",
  previewBackdrop: "#070A12",
  previewBorder: "#1C253B",
};

export type ThemeColors = Record<keyof typeof lightColors, string>;
export type ThemeMode = "light" | "dark";

/** Default exported palette — Daylight Field Clarity. */
export const colors: ThemeColors = { ...lightColors };

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

/** Weight-keyed Plus Jakarta Sans families (loaded in app/_layout.tsx). */
export const fonts = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  display: "Fraunces_500Medium",
  displayStrong: "Fraunces_600SemiBold",
} as const;

export const typography = {
  display: {
    fontSize: 32,
    fontWeight: "700" as const,
    fontFamily: fonts.bold,
    letterSpacing: -0.6,
    lineHeight: 38,
  },
  title1: {
    fontSize: 24,
    fontWeight: "700" as const,
    fontFamily: fonts.bold,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  title2: {
    fontSize: 20,
    fontWeight: "700" as const,
    fontFamily: fonts.bold,
    letterSpacing: -0.3,
    lineHeight: 26,
  },
  title3: {
    fontSize: 17,
    fontWeight: "700" as const,
    fontFamily: fonts.bold,
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  body: {
    fontSize: 15,
    fontWeight: "400" as const,
    fontFamily: fonts.regular,
    lineHeight: 21,
  },
  bodyStrong: {
    fontSize: 15,
    fontWeight: "600" as const,
    fontFamily: fonts.semibold,
    lineHeight: 21,
  },
  callout: {
    fontSize: 14,
    fontWeight: "400" as const,
    fontFamily: fonts.regular,
    lineHeight: 20,
  },
  footnote: {
    fontSize: 12.5,
    fontWeight: "400" as const,
    fontFamily: fonts.regular,
    lineHeight: 17,
  },
  caption: {
    fontSize: 11.5,
    fontWeight: "600" as const,
    fontFamily: fonts.semibold,
    lineHeight: 15,
    letterSpacing: 0.15,
  },
  overline: {
    fontSize: 11,
    fontWeight: "700" as const,
    fontFamily: fonts.bold,
    lineHeight: 14,
    letterSpacing: 0.5,
    textTransform: "uppercase" as const,
  },
  numeral: {
    fontSize: 22,
    fontWeight: "700" as const,
    fontFamily: fonts.bold,
    letterSpacing: -0.4,
    lineHeight: 26,
  },
};

export const shadow = {
  soft: {
    boxShadow: "0 1px 3px rgba(14, 27, 51, 0.06)",
    shadowColor: "#0E1B33",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  float: {
    boxShadow: "0 6px 18px rgba(14, 33, 72, 0.24)",
    shadowColor: "#0E2148",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 16,
    elevation: 6,
  },
};

export const layout = {
  screenPad: 16,
  tabBarHeight: 68,
  hitSlop: { top: 10, bottom: 10, left: 10, right: 10 },
} as const;
