import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import {
  darkColors,
  lightColors,
  type ThemeColors,
  type ThemeMode,
} from "./tokens";

const THEME_STORAGE_KEY = "jnic_theme_mode";

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  palette: ThemeColors;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "light",
  isDark: false,
  palette: lightColors,
  setMode: () => {},
  toggleMode: () => {},
});

async function readStoredTheme(): Promise<ThemeMode | null> {
  try {
    if (Platform.OS === "web") {
      const v = typeof localStorage !== "undefined" ? localStorage.getItem(THEME_STORAGE_KEY) : null;
      return v === "dark" || v === "light" ? v : null;
    }
    const v = await SecureStore.getItemAsync(THEME_STORAGE_KEY);
    return v === "dark" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

async function writeStoredTheme(mode: ThemeMode): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") localStorage.setItem(THEME_STORAGE_KEY, mode);
      return;
    }
    await SecureStore.setItemAsync(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore storage failures
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("light");

  useEffect(() => {
    void readStoredTheme().then((stored) => {
      if (stored) setModeState(stored);
    });
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void writeStoredTheme(next);
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next: ThemeMode = prev === "light" ? "dark" : "light";
      void writeStoredTheme(next);
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === "dark",
      palette: mode === "dark" ? darkColors : lightColors,
      setMode,
      toggleMode,
    }),
    [mode, setMode, toggleMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function useThemedStyles<T>(createStyles: (palette: ThemeColors) => T) {
  const { palette } = useTheme();
  return useMemo(
    () => ({ palette, styles: createStyles(palette) }),
    [palette, createStyles],
  );
}
