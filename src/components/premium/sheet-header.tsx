import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { radius, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


export function SheetHeader({
  title,
  subtitle,
  onClose,
  closeDisabled = false,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  closeDisabled?: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <View style={styles.wrap}>
      <View style={styles.handle} />
      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          disabled={closeDisabled}
          onPress={onClose}
          style={({ pressed }) => [
            styles.close,
            closeDisabled && styles.disabled,
            pressed && !closeDisabled && styles.pressed,
          ]}
        >
          <Ionicons name="close" size={20} color={palette.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  wrap: {
    paddingBottom: spacing.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: palette.border,
    alignSelf: "center",
    marginBottom: spacing.md,
  },
  row: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...typography.title2,
    color: palette.textPrimary,
  },
  subtitle: {
    ...typography.footnote,
    color: palette.textMuted,
    marginTop: 2,
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: palette.bgSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
});
