import { StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Screen } from "@/src/components/ui";
import { PremiumHeader, SurfaceCard } from "@/src/components/premium/screen";
import {
  layout,
  radius,
  spacing,
  typography,
  type ThemeColors,
} from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


export default function LibraryScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  return (
    <Screen padded={false}>
      <View style={styles.root}>
        <PremiumHeader
          title="Library"
          subtitle="Sermons and books from HQ"
          icon="library-outline"
          tone="light"
        />
        <SurfaceCard style={styles.card} elevated>
          <View style={styles.iconWell}>
            <Ionicons name="book-outline" size={28} color={palette.goldText} />
          </View>
          <Text style={styles.badge}>Coming soon</Text>
          <Text style={styles.title}>Gospel sermons and books</Text>
          <Text style={styles.body}>
            HQ will publish sermons you can watch for free and books you can
            purchase here. This shelf stays empty until that catalog is ready.
          </Text>
        </SurfaceCard>
      </View>
    </Screen>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: layout.screenPad,
    backgroundColor: palette.bgBase,
  },
  card: {
    marginTop: spacing.sm,
    padding: spacing.lg,
    alignItems: "center",
    gap: spacing.sm,
  },
  iconWell: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.goldSoft,
    marginBottom: spacing.xs,
  },
  badge: {
    ...typography.overline,
    color: palette.goldText,
  },
  title: {
    ...typography.title3,
    color: palette.textPrimary,
    textAlign: "center",
  },
  body: {
    ...typography.callout,
    color: palette.textMuted,
    textAlign: "center",
    maxWidth: 320,
  },
});
