import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PrimaryButton } from "@/src/components/ui";
import { EmptyPanel } from "@/src/components/premium/states";
import { layout, spacing, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


export default function NotFoundScreen() {
  const { palette, styles } = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.lg,
        },
      ]}
    >
      <EmptyPanel
        icon="compass-outline"
        title="Page not found"
        body="This destination is unavailable or may have moved."
      />
      <PrimaryButton
        label="Return home"
        tone="navy"
        onPress={() => router.replace("/")}
      />
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "center",
    gap: spacing.md,
    paddingHorizontal: layout.screenPad,
    backgroundColor: palette.bgBase,
  },
});
