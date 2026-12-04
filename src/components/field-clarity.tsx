import { useCallback } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import {
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/src/theme/theme-context";
import { fonts, radius, shadow } from "@/src/theme/tokens";

type IonName = React.ComponentProps<typeof Ionicons>["name"];

/** Exact Field Clarity Native Top App Bar (Navy primary bar & Surface subview bar with circular back button). */
export function FieldTopBar({
  title,
  subtitle,
  crest,
  tone = "navy",
  onBack,
  unreadCount = 0,
  onNotifications,
  synced = true,
  rightBadge,
}: {
  title: string;
  subtitle?: string;
  crest?: string;
  tone?: "navy" | "surface";
  onBack?: () => void;
  unreadCount?: number;
  onNotifications?: () => void;
  synced?: boolean;
  rightBadge?: { label: string; tone?: "ok" | "warn" | "gold" };
}) {
  const insets = useSafeAreaInsets();
  const { palette, isDark } = useTheme();
  const isSurface = tone === "surface";
  const barStyle = isDark || !isSurface ? "light" : "dark";

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(barStyle, true);
      RNStatusBar.setBarStyle(
        barStyle === "light" ? "light-content" : "dark-content",
        true,
      );
      return () => {
        if (isSurface) {
          setStatusBarStyle("light", true);
          RNStatusBar.setBarStyle("light-content", true);
        }
      };
    }, [barStyle, isSurface]),
  );

  return (
    <View
      style={[
        styles.topBar,
        {
          paddingTop: insets.top + 8,
          backgroundColor: isSurface ? palette.bgSurface : palette.navy,
          borderBottomWidth: isSurface ? 1 : 0,
          borderBottomColor: palette.borderSubtle,
        },
      ]}
    >
      <View style={styles.topBarLeft}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={onBack}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: isSurface
                  ? palette.bgSubtle
                  : "rgba(255,255,255,0.08)",
              },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color={isSurface ? palette.textPrimary : palette.textOnNavy}
            />
          </Pressable>
        ) : crest ? (
          <View style={styles.brandCrest}>
            <Text style={styles.brandCrestText}>{crest}</Text>
          </View>
        ) : null}

        <View style={styles.titles}>
          <Text
            style={[
              styles.barTitle,
              { color: isSurface ? palette.textPrimary : palette.textOnNavy },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.barSub,
                {
                  color: isSurface
                    ? palette.textMuted
                    : palette.textOnNavyMuted,
                },
              ]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.topBarActions}>
        {!isSurface ? (
          <View
            style={[
              styles.syncPill,
              !synced && { backgroundColor: "rgba(245, 158, 11, 0.24)" },
            ]}
          >
            <View
              style={[
                styles.syncDot,
                { backgroundColor: synced ? "#4ADE80" : "#FBBF24" },
              ]}
            />
            <Text
              style={[
                styles.syncText,
                { color: synced ? palette.textOnNavy : "#FDE68A" },
              ]}
            >
              {synced ? "Synced" : "Offline"}
            </Text>
          </View>
        ) : null}

        {rightBadge ? (
          <View
            style={[
              styles.badgePill,
              {
                backgroundColor:
                  rightBadge.tone === "warn"
                    ? palette.warningSoft
                    : rightBadge.tone === "gold"
                      ? palette.goldSoft
                      : palette.successSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.badgePillText,
                {
                  color:
                    rightBadge.tone === "warn"
                      ? palette.warning
                      : rightBadge.tone === "gold"
                        ? palette.goldText
                        : palette.success,
                },
              ]}
            >
              {rightBadge.label}
            </Text>
          </View>
        ) : null}

        {onNotifications ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            onPress={onNotifications}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: isSurface
                  ? palette.bgSubtle
                  : "rgba(255,255,255,0.08)",
              },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="notifications-outline"
              size={20}
              color={isSurface ? palette.textPrimary : palette.textOnNavy}
            />
            {unreadCount > 0 ? (
              <View
                style={[
                  styles.unreadBadge,
                  { borderColor: isSurface ? palette.bgSurface : palette.navy },
                ]}
              >
                <Text style={styles.unreadText}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Exact v1 Material 3 Segmented Control (used for Territory | Directorate Dual-Hat switch). */
export function DualHatSegmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  const { palette } = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: palette.bgSubtle }]}>
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <Pressable
            key={opt.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.id)}
            style={[
              styles.segBtn,
              active && [
                styles.segBtnActive,
                { backgroundColor: palette.bgSurface },
              ],
            ]}
          >
            <Text
              style={[
                styles.segLabel,
                {
                  color: active ? palette.textPrimary : palette.textMuted,
                  fontFamily: active ? fonts.bold : fonts.semibold,
                },
              ]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Warm Field Clarity Primary Action Card with circular navy action indicator. */
export function FieldActionCard({
  badge,
  title,
  subtitle,
  icon = "chevron-forward",
  done = false,
  onPress,
}: {
  badge: string;
  title: string;
  subtitle: string;
  icon?: IonName;
  done?: boolean;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionCard,
        {
          backgroundColor: palette.bgSurface,
          borderColor: done ? palette.success : palette.goldBorder,
        },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.actionCopy}>
        <View
          style={[
            styles.actionBadge,
            { backgroundColor: done ? palette.successSoft : palette.goldSoft },
          ]}
        >
          <Text
            style={[
              styles.actionBadgeText,
              { color: done ? palette.success : palette.goldText },
            ]}
          >
            {badge}
          </Text>
        </View>
        <Text style={[styles.actionTitle, { color: palette.textPrimary }]}>
          {title}
        </Text>
        <Text style={[styles.actionSub, { color: palette.textMuted }]}>
          {subtitle}
        </Text>
      </View>
      <View
        style={[
          styles.actionCircle,
          { backgroundColor: done ? palette.success : palette.navy },
        ]}
      >
        <Ionicons
          name={done ? "checkmark" : icon}
          size={18}
          color="#FFFFFF"
        />
      </View>
    </Pressable>
  );
}

export interface CorridorStop {
  label: string;
  stat: string;
  state: "done" | "active" | "warn" | "idle";
  code?: string;
}

/** Live Rollup Corridor (Branch → Zone → State → HQ) and Directorate Ladder (D1 → D4). */
export function RollupCorridorCard({
  title,
  pillLabel,
  stops,
  fillPercent,
  onPressStop,
}: {
  title: string;
  pillLabel: string;
  stops: CorridorStop[];
  fillPercent: number;
  onPressStop?: (label: string) => void;
}) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.corridorCard,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.border,
        },
      ]}
    >
      <View style={styles.corridorHead}>
        <Text style={[styles.corridorTitle, { color: palette.textPrimary }]}>
          {title}
        </Text>
        <View
          style={[styles.corridorPill, { backgroundColor: palette.bgSubtle }]}
        >
          <Ionicons
            name="calendar-outline"
            size={12}
            color={palette.textMuted}
          />
          <Text style={[styles.corridorPillText, { color: palette.textMuted }]}>
            {pillLabel}
          </Text>
        </View>
      </View>

      <View style={styles.corridorTrack}>
        <View
          style={[styles.corridorLine, { backgroundColor: palette.border }]}
        >
          <View
            style={[
              styles.corridorFill,
              {
                width: `${Math.min(100, Math.max(8, fillPercent))}%`,
                backgroundColor: palette.navy,
              },
            ]}
          />
        </View>

        {stops.map((stop, idx) => {
          const bg =
            stop.state === "done"
              ? palette.success
              : stop.state === "active"
                ? palette.gold
                : stop.state === "warn"
                  ? palette.warningSoft
                  : palette.bgSubtle;
          const fg =
            stop.state === "done" || stop.state === "active"
              ? "#FFFFFF"
              : stop.state === "warn"
                ? palette.warning
                : palette.textMuted;

          return (
            <Pressable
              key={stop.label}
              disabled={!onPressStop}
              onPress={() => onPressStop?.(stop.label)}
              style={styles.corridorStop}
            >
              <View style={[styles.stopNode, { backgroundColor: bg }]}>
                {stop.state === "done" ? (
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                ) : (
                  <Text style={[styles.stopCode, { color: fg }]}>
                    {stop.code ?? String(idx + 1)}
                  </Text>
                )}
              </View>
              <Text
                style={[styles.stopLabel, { color: palette.textPrimary }]}
                numberOfLines={1}
              >
                {stop.label}
              </Text>
              <Text
                style={[styles.stopStat, { color: palette.textMuted }]}
                numberOfLines={1}
              >
                {stop.stat}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** 3-Column Field Clarity KPI Strip. */
export function FieldKpiGrid({
  items,
  style,
}: {
  items: {
    value: string;
    label: string;
    delta?: string;
    tone?: "up" | "warn" | "err" | "muted";
  }[];
  style?: ViewStyle;
}) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.kpiGrid,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      {items.map((item, idx) => {
        const deltaColor =
          item.tone === "up"
            ? palette.success
            : item.tone === "warn"
              ? palette.warning
              : item.tone === "err"
                ? palette.error
                : palette.textMuted;
        return (
          <View
            key={item.label}
            style={[
              styles.kpiCell,
              idx < items.length - 1 && {
                borderRightWidth: 1,
                borderRightColor: palette.borderSubtle,
              },
            ]}
          >
            <Text
              style={[styles.kpiVal, { color: palette.textPrimary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {item.value}
            </Text>
            <Text
              style={[styles.kpiLbl, { color: palette.textMuted }]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
            {item.delta ? (
              <Text
                style={[styles.kpiDelta, { color: deltaColor }]}
                numberOfLines={1}
              >
                {item.delta}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** Thumb-zone Material 3 Extended FAB. */
export function FieldExtendedFab({
  label,
  icon = "add",
  onPress,
}: {
  label: string;
  icon?: IonName;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        shadow.float,
        { backgroundColor: palette.fabBg },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={icon} size={18} color={palette.fabText} />
      <Text style={[styles.fabText, { color: palette.fabText }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  topBarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  brandCrest: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(212, 168, 79, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(212, 168, 79, 0.36)",
    alignItems: "center",
    justifyContent: "center",
  },
  brandCrestText: {
    color: "#E5C172",
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  barTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    letterSpacing: -0.3,
  },
  barSub: {
    fontFamily: fonts.medium,
    fontSize: 12,
    marginTop: 1,
  },
  topBarActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  syncPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  syncDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  syncText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
  },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  badgePillText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadBadge: {
    position: "absolute",
    top: 5,
    right: 5,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  unreadText: {
    color: "#FFFFFF",
    fontFamily: fonts.bold,
    fontSize: 9.5,
  },
  segmented: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  segBtnActive: {
    ...shadow.soft,
  },
  segLabel: {
    fontSize: 13,
  },
  actionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...shadow.soft,
  },
  actionCopy: {
    flex: 1,
    minWidth: 0,
  },
  actionBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  actionBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  actionTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  actionSub: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 17,
  },
  actionCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  corridorCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    ...shadow.soft,
  },
  corridorHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  corridorTitle: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
  },
  corridorPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  corridorPillText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
  },
  corridorTrack: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    position: "relative",
  },
  corridorLine: {
    position: "absolute",
    left: 26,
    right: 26,
    top: 13,
    height: 2,
  },
  corridorFill: {
    height: 2,
  },
  corridorStop: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  stopNode: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  stopCode: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  stopLabel: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
  },
  stopStat: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
  },
  kpiGrid: {
    flexDirection: "row",
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    ...shadow.soft,
  },
  kpiCell: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 11,
  },
  kpiVal: {
    fontFamily: fonts.bold,
    fontSize: 18,
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
  kpiLbl: {
    fontFamily: fonts.medium,
    fontSize: 11,
    marginTop: 2,
  },
  kpiDelta: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    marginTop: 3,
  },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 16,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  fabText: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
  },
  pressed: {
    opacity: 0.78,
  },
});
