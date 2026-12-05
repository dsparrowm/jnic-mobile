import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  type KeyboardEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from "react-native";

type MeasurableInput = {
  measureInWindow?: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
  measureLayout?: (...args: any[]) => void;
};

const FOCUSED_INPUT_MARGIN = 88;

const KeyboardAwareInputFocusContext = createContext<
  (input: MeasurableInput | null) => void
>(() => {});

export function useKeyboardAwareInputFocus() {
  return useContext(KeyboardAwareInputFocusContext);
}

/**
 * ScrollView for app screens and form sheets. Besides expanding the scrollable
 * area when Android pans instead of resizing, it listens to focus notifications
 * from the shared inputs and scrolls the focused field into the visible part
 * of the viewport. This centralizes keyboard behavior instead of hand-tuning
 * every form screen.
 */
export const KeyboardAwareScrollView = forwardRef<ScrollView, ScrollViewProps>(
  function KeyboardAwareScrollView(
    { contentContainerStyle, onScroll, ...props },
    forwardedRef,
  ) {
    const innerRef = useRef<ScrollView | null>(null);
    const scrollYRef = useRef(0);
    const keyboardYRef = useRef<number | null>(null);
    const focusedInputRef = useRef<MeasurableInput | null>(null);
    const [keyboardInset, setKeyboardInset] = useState(0);

    useImperativeHandle(
      forwardedRef,
      () => innerRef.current as ScrollView,
      [],
    );

    const measureKeyboardOverlap = useCallback(() => {
      const keyboardY = keyboardYRef.current;
      if (keyboardY == null) {
        setKeyboardInset(0);
        return;
      }
      requestAnimationFrame(() => {
        const scrollView = innerRef.current as (ScrollView & MeasurableInput) | null;
        scrollView?.measureInWindow?.(
          (_x: number, y: number, _width: number, height: number) => {
            const overlap = Math.max(0, y + height - keyboardY);
            setKeyboardInset(
              (overlap > 4 ? overlap : 0) + FOCUSED_INPUT_MARGIN,
            );
          },
        );
      });
    }, []);

    const scrollInputIntoView = useCallback((input: MeasurableInput | null) => {
      const scrollView = innerRef.current as
        | (ScrollView & MeasurableInput & { getInnerViewRef?: () => unknown })
        | null;
      if (!input?.measureInWindow || !scrollView?.measureInWindow) return;

      const scrollToContentFrame = (contentTop: number, inputHeight: number) => {
        scrollView.measureInWindow?.(
          (
            _scrollX: number,
            scrollScreenY: number,
            _scrollWidth: number,
            scrollHeight: number,
          ) => {
            const viewportBottom = scrollScreenY + scrollHeight;
            const keyboardY = keyboardYRef.current;
            const visibleBottom =
              keyboardY == null
                ? viewportBottom
                : Math.min(viewportBottom, keyboardY);
            const visibleHeight = visibleBottom - scrollScreenY;
            const targetY =
              contentTop + inputHeight + FOCUSED_INPUT_MARGIN - visibleHeight;

            if (targetY > scrollYRef.current + 1) {
              innerRef.current?.scrollTo({
                y: Math.max(0, targetY),
                animated: Platform.OS !== "android",
              });
            }
          },
        );
      };

      const fallbackToWindowMeasurement = () => {
        input.measureInWindow?.(
          (_inputX, inputY, _inputWidth, inputHeight) => {
            scrollView.measureInWindow?.(
              (
                _scrollX: number,
                scrollY: number,
                _scrollWidth: number,
                scrollHeight: number,
              ) => {
                const viewportBottom = scrollY + scrollHeight;
                const keyboardY = keyboardYRef.current;
                const visibleBottom =
                  keyboardY == null
                    ? viewportBottom
                    : Math.min(viewportBottom, keyboardY);
                const overlap =
                  inputY + inputHeight + FOCUSED_INPUT_MARGIN - visibleBottom;
                if (overlap > 0) {
                  innerRef.current?.scrollTo({
                    y: Math.max(0, scrollYRef.current + overlap),
                    animated: Platform.OS !== "android",
                  });
                }
              },
            );
          },
        );
      };

      if (input.measureLayout) {
        const innerView = scrollView.getInnerViewRef?.() ?? scrollView;
        input.measureLayout(
          innerView,
          (_left: number, top: number, _width: number, height: number) =>
            scrollToContentFrame(top, height),
          fallbackToWindowMeasurement,
        );
      } else {
        fallbackToWindowMeasurement();
      }
    }, []);

    const notifyInputFocus = useCallback(
      (input: MeasurableInput | null) => {
        focusedInputRef.current = input;
        // Android dispatches focus before keyboard geometry/layout has settled.
        const delays = Platform.OS === "android" ? [80, 220, 450, 750, 1100] : [0];
        for (const delay of delays) {
          setTimeout(() => scrollInputIntoView(input), delay);
        }
      },
      [scrollInputIntoView],
    );

    useEffect(() => {
      const show = (event: KeyboardEvent) => {
        keyboardYRef.current = event.endCoordinates.screenY;
        measureKeyboardOverlap();
        if (Platform.OS === "android") {
          setTimeout(measureKeyboardOverlap, 180);
          setTimeout(measureKeyboardOverlap, 420);
          setTimeout(() => scrollInputIntoView(focusedInputRef.current), 260);
          setTimeout(() => scrollInputIntoView(focusedInputRef.current), 500);
          setTimeout(() => scrollInputIntoView(focusedInputRef.current), 800);
          setTimeout(() => scrollInputIntoView(focusedInputRef.current), 1100);
        }
      };
      const hide = () => {
        keyboardYRef.current = null;
        setKeyboardInset(0);
      };
      const subscriptions = [
        Keyboard.addListener("keyboardDidShow", show),
        Keyboard.addListener("keyboardDidHide", hide),
        Keyboard.addListener("keyboardWillShow", show),
        Keyboard.addListener("keyboardWillHide", hide),
      ];
      return () => subscriptions.forEach((subscription) => subscription.remove());
    }, [measureKeyboardOverlap, scrollInputIntoView]);

    const handleScroll = useCallback(
      (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrollYRef.current = event.nativeEvent.contentOffset.y;
        onScroll?.(event);
      },
      [onScroll],
    );

    const flattenedContentStyle = StyleSheet.flatten(contentContainerStyle);
    const basePaddingBottom =
      typeof flattenedContentStyle?.paddingBottom === "number"
        ? flattenedContentStyle.paddingBottom
        : 0;
    const contextValue = useMemo(() => notifyInputFocus, [notifyInputFocus]);

    return (
      <KeyboardAwareInputFocusContext.Provider value={contextValue}>
        <ScrollView
          ref={innerRef}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          {...props}
          scrollEventThrottle={props.scrollEventThrottle ?? 16}
          onScroll={handleScroll}
          contentContainerStyle={[
            contentContainerStyle,
            keyboardInset > 0
              ? { paddingBottom: basePaddingBottom + keyboardInset }
              : null,
          ]}
        />
      </KeyboardAwareInputFocusContext.Provider>
    );
  },
);
