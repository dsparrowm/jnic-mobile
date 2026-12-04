import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { radius, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


export function NotificationBell({
  unreadCount,
  onPress,
  tone = "light",
}: {
  unreadCount: number;
  onPress: () => void;
  tone?: "light" | "navy";
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const onNavy = tone === "navy";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        unreadCount > 0
          ? `Notifications, ${unreadCount} unread`
          : "Notifications"
      }
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        onNavy ? styles.buttonNavy : styles.buttonLight,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={unreadCount > 0 ? "notifications" : "notifications-outline"}
        size={22}
        color={onNavy ? palette.gold : palette.textPrimary}
      />
      {unreadCount > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadCount > 9 ? "9+" : unreadCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonLight: {
    backgroundColor: palette.whiteGlow,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  buttonNavy: {
    backgroundColor: palette.whiteGlow,
  },
  pressed: {
    opacity: 0.85,
  },
  badge: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: radius.full,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.gold,
  },
  badgeText: {
    ...typography.caption,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: palette.goldForeground,
  },
});
