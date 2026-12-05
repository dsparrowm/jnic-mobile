import Ionicons from "@expo/vector-icons/Ionicons";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { formatRole } from "@/src/lib/format";
import type { AuthUser } from "@/src/lib/api";
import { Avatar } from "@/src/components/ui";
import { StatusPill } from "@/src/components/premium/controls";
import { layout, radius, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

export function ProfileHero({
  user,
  title,
  meta,
  topInset,
  imageUri,
  uploading,
  onPhotoPress,
}: {
  user: AuthUser | null;
  title: string;
  meta: string;
  topInset: number;
  imageUri?: string | null;
  uploading?: boolean;
  onPhotoPress: () => void;
}) {
  const { palette, styles } = useThemedStyles(createStyles);

  return (
    <View
      style={[
        styles.hero,
        {
          paddingTop: topInset + spacing.md,
          backgroundColor: palette.bgBase,
          borderBottomColor: palette.borderSubtle,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Change profile photo"
        onPress={onPhotoPress}
        disabled={uploading}
        style={({ pressed }) => [styles.avatarWrap, pressed && styles.pressed]}
      >
        <Avatar
          name={user?.name}
          imageUri={imageUri ?? user?.profilePicUrl}
          size={80}
        />
        <View
          style={[
            styles.cameraBadge,
            { backgroundColor: palette.gold, borderColor: palette.bgBase },
          ]}
        >
          {uploading ? (
            <ActivityIndicator size="small" color={palette.goldForeground} />
          ) : (
            <Ionicons name="camera" size={14} color={palette.goldForeground} />
          )}
        </View>
      </Pressable>

      <Text style={[styles.name, { color: palette.textPrimary }]} numberOfLines={2}>
        {user?.name ?? "Pastor"}
      </Text>
      <StatusPill label={formatRole(user?.role)} tone="warning" />
      <Text style={[styles.title, { color: palette.textPrimary }]} numberOfLines={1}>
        {title}
      </Text>
      {meta ? (
        <Text style={[styles.meta, { color: palette.textMuted }]} numberOfLines={2}>
          {meta}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  hero: {
    alignItems: "center",
    backgroundColor: palette.bgBase,
    paddingHorizontal: layout.screenPad,
    paddingBottom: spacing.lg,
    gap: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
  },
  avatarWrap: {
    marginBottom: spacing.sm,
  },
  cameraBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: radius.full,
    backgroundColor: palette.gold,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: palette.bgBase,
  },
  name: {
    ...typography.title2,
    color: palette.textPrimary,
    textAlign: "center",
  },
  title: {
    ...typography.callout,
    color: palette.textPrimary,
    fontWeight: "600",
    marginTop: spacing.xs,
    textAlign: "center",
  },
  meta: {
    ...typography.footnote,
    color: palette.textMuted,
    textAlign: "center",
  },
  pressed: {
    opacity: 0.9,
  },
});
