import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, spacing, typography } from "@/src/theme/tokens";
import { useTheme } from "@/src/theme/theme-context";

export function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "success" | "warning" | "info" | "danger" | "neutral";
}) {
  const { palette } = useTheme();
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
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.search,
        { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle },
      ]}
    >
      <Ionicons name="search" size={18} color={palette.textMuted} />
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textMuted}
        autoCapitalize="none"
        style={[styles.searchInput, { color: palette.textPrimary }]}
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
  const { palette } = useTheme();
  return (
    <View style={[styles.month, { backgroundColor: palette.bgSurface }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous month"
        onPress={onPrevious}
        style={({ pressed }) => [
          styles.monthButton,
          { backgroundColor: palette.bgSubtle },
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="chevron-back" size={20} color={palette.textPrimary} />
      </Pressable>
      <View style={styles.monthCopy}>
        <Text style={[styles.monthLabel, { color: palette.textPrimary }]}>{monthNames[month - 1]}</Text>
        <Text style={[styles.yearLabel, { color: palette.textMuted }]}>{year}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next month"
        onPress={onNext}
        style={({ pressed }) => [
          styles.monthButton,
          { backgroundColor: palette.bgSubtle },
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="chevron-forward" size={20} color={palette.textPrimary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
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
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
  },
  searchInput: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
  },
  month: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.bgSurface,
    borderRadius: radius.lg,
    padding: spacing.sm,
  },
  monthButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.bgSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  monthCopy: {
    alignItems: "center",
  },
  monthLabel: {
    ...typography.title3,
    color: colors.textPrimary,
  },
  yearLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  pressed: {
    opacity: 0.7,
  },
});
