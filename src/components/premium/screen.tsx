import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemedStyles } from "@/src/theme/theme-context";
import { layout, radius, shadow, spacing, typography, type ThemeColors } from "@/src/theme/tokens";

export function PremiumHeader({
  title,
  subtitle,
  icon,
  right,
  tone = "navy",
}: {
  title: string;
  subtitle?: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  right?: React.ReactNode;
  tone?: "navy" | "light";
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  const light = tone === "light";
  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: light ? palette.bgSurface : palette.navy,
          borderBottomColor: palette.borderSubtle,
          paddingTop: insets.top + spacing.sm,
        },
        light && styles.headerLight,
      ]}
    >
      <View style={styles.headerRow}>
        {icon ? (
          <View
            style={[
              styles.iconWell,
              {
                backgroundColor: light
                  ? palette.bgSubtle
                  : "rgba(212, 168, 79, 0.16)",
              },
            ]}
          >
            <Ionicons
              name={icon}
              size={18}
              color={light ? palette.goldText : "#E5C172"}
            />
          </View>
        ) : null}
        <View style={styles.headerCopy}>
          <Text
            style={[
              styles.title,
              { color: light ? palette.textPrimary : palette.textOnNavy },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.subtitle,
                { color: light ? palette.textMuted : palette.textOnNavyMuted },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
    </View>
  );
}

export function SurfaceCard({
  children,
  style,
  elevated = false,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);

  return (
    <View
      style={[
        styles.surface,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.border,
        },
        elevated && shadow.soft,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionHeader({
  title,
  meta,
}: {
  title: string;
  meta?: string;
}) {
  const { palette, styles } = useThemedStyles(createStyles);

  return (
    <View style={styles.sectionRow}>
      <Text style={[styles.section, { color: palette.textMuted }]}>{title}</Text>
      {meta ? (
        <Text style={[styles.sectionMeta, { color: palette.textMuted }]}>
          {meta}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  header: {
    marginHorizontal: -layout.screenPad,
    paddingHorizontal: layout.screenPad,
    paddingBottom: 38,
    backgroundColor: palette.navy,
    marginBottom: -16,
  },
  headerLight: {
    backgroundColor: palette.bgBase,
    paddingBottom: spacing.md,
    marginBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
  },
  headerRow: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  iconWell: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.goldSoft,
  },
  iconWellLight: {
    backgroundColor: palette.bgSubtle,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...typography.title1,
    color: palette.textOnNavy,
  },
  titleLight: {
    color: palette.textPrimary,
  },
  subtitle: {
    ...typography.footnote,
    color: palette.textOnNavyMuted,
    marginTop: 2,
  },
  subtitleLight: {
    color: palette.textMuted,
  },

  surface: {
    backgroundColor: palette.bgSurface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.borderSubtle,
  },
  sectionRow: {
    minHeight: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  section: {
    ...typography.overline,
    color: palette.textMuted,
  },
  sectionMeta: {
    ...typography.caption,
    color: palette.textMuted,
  },
});
