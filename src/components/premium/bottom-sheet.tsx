import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, spacing, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";
import { KeyboardAwareScrollView } from "../keyboard-aware-scroll-view";


/**
 * A real bottom sheet on every platform: dimmed backdrop that taps to dismiss,
 * content anchored to the bottom with a rounded top edge. `pageSheet` modals
 * render fullscreen on Android, which read as a page with dead space — this
 * keeps the sheet affordance consistent.
 */
export function BottomSheet({
  visible,
  onClose,
  children,
  footer,
  scrollable = false,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Fixed bottom action area; kept visible while a scrollable sheet body moves. */
  footer?: React.ReactNode;
  /** Wrap the body in a ScrollView for form-style sheets. */
  scrollable?: boolean;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const rootRef = useRef<View>(null);
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const showSubscription = Keyboard.addListener("keyboardDidShow", (event) => {
      requestAnimationFrame(() => {
        rootRef.current?.measureInWindow((_x, y, _width, height) => {
          setKeyboardOverlap(
            Math.max(0, y + height - event.endCoordinates.screenY),
          );
        });
      });
    });
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardOverlap(0);
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [window.height]);

  const keyboardOpen = Platform.OS === "android" && keyboardOverlap > 4;
  const sheetMaxHeight = keyboardOpen
    ? Math.max(
        240,
        window.height - keyboardOverlap - insets.top - spacing.xl,
      )
    : "88%";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View ref={rootRef} style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          onPress={onClose}
          style={styles.backdrop}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={[
            styles.avoiding,
            keyboardOpen ? { paddingBottom: keyboardOverlap } : null,
          ]}
        >
          <View
            style={[
              styles.sheet,
              {
                maxHeight: sheetMaxHeight,
                paddingBottom: Math.max(insets.bottom, spacing.md),
              },
            ]}
          >
            <KeyboardAwareScrollView
              style={styles.scroll}
              contentContainerStyle={
                scrollable ? styles.scrollContent : styles.bodyContent
              }
              scrollEnabled={scrollable || keyboardOpen}
              showsVerticalScrollIndicator={false}
            >
              {children}
            </KeyboardAwareScrollView>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  avoiding: {
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: palette.overlay,
  },
  sheet: {
    backgroundColor: palette.bgSurface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.md,
    maxHeight: "88%",
    overflow: "hidden",
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    paddingBottom: spacing.lg,
  },
  bodyContent: {
    paddingBottom: spacing.sm,
  },
  footer: {
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.borderSubtle,
  },
});
