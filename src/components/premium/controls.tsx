import Ionicons from "@expo/vector-icons/Ionicons";
import { useRef } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { radius, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";
import { useKeyboardAwareInputFocus } from "../keyboard-aware-scroll-view";


export function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "success" | "warning" | "info" | "danger" | "neutral";
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const config = {
    success: { foreground: palette.success, background: palette.successSoft },
    warning: { foreground: palette.warning, background: palette.warningSoft },
    info: { foreground: palette.info, background: palette.infoSoft },
    danger: { foreground: palette.error, background: palette.errorSoft },
    neutral: { foreground: palette.textMuted, background: palette.bgSubtle },
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: config.background }]}>
      <Text style={[styles.pillText, { color: config.foreground }]}>{label}</Text>
    </View>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const inputRef = useRef<TextInput>(null);
  const notifyKeyboardAwareFocus = useKeyboardAwareInputFocus();
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={palette.textMuted} />
      <TextInput
        ref={inputRef}
        accessibilityLabel={placeholder}
        onFocus={() => notifyKeyboardAwareFocus(inputRef.current)}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textMuted}
        autoCapitalize="none"
        style={styles.searchInput}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={8}
          onPress={() => onChangeText("")}
        >
          <Ionicons name="close-circle" size={18} color={palette.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function MonthPicker({
  month,
  year,
  monthNames,
  onPrevious,
  onNext,
}: {
  month: number;
  year: number;
  monthNames: string[];
  onPrevious: () => void;
  onNext: () => void;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.month}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous month"
        onPress={onPrevious}
        style={({ pressed }) => [styles.monthButton, pressed && styles.pressed]}
      >
        <Ionicons name="chevron-back" size={20} color={palette.textPrimary} />
      </Pressable>
      <View style={styles.monthCopy}>
        <Text style={styles.monthLabel}>{monthNames[month - 1]}</Text>
        <Text style={styles.yearLabel}>{year}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next month"
        onPress={onNext}
        style={({ pressed }) => [styles.monthButton, pressed && styles.pressed]}
      >
        <Ionicons name="chevron-forward" size={20} color={palette.textPrimary} />
      </Pressable>
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  pill: {
    minHeight: 26,
    alignSelf: "flex-start",
    justifyContent: "center",
    borderRadius: radius.full,
    paddingHorizontal: 9,
  },
  pillText: {
    ...typography.caption,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  search: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: palette.bgSurface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderSubtle,
  },
  searchInput: {
    ...typography.body,
    color: palette.textPrimary,
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
  },
  month: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: palette.bgSurface,
    borderRadius: radius.lg,
    padding: spacing.sm,
  },
  monthButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: palette.bgSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  monthCopy: {
    alignItems: "center",
  },
  monthLabel: {
    ...typography.title3,
    color: palette.textPrimary,
  },
  yearLabel: {
    ...typography.caption,
    color: palette.textMuted,
  },
  pressed: {
    opacity: 0.7,
  },
});
