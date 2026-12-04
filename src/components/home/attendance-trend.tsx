import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/src/theme/theme-context";
import { fonts, radius, shadow, spacing, typography } from "@/src/theme/tokens";

type TrendPoint = {
  weekOf: string;
  weekLabel: string;
  total: number;
};

export function AttendanceTrend({
  points,
  subtitle = "All nationally submitted reports",
}: {
  points: TrendPoint[];
  subtitle?: string;
}) {
  const { palette } = useTheme();
  const max = Math.max(...points.map((point) => point.total), 0);
  const latest = points.at(-1)?.total ?? 0;
  const previous = points.at(-2)?.total ?? 0;
  const change =
    previous > 0 ? Math.round(((latest - previous) / previous) * 100) : 0;
  const summary =
    points.length === 0
      ? "No attendance trend data"
      : `Six week attendance trend. Latest total ${latest}. ${
          change === 0
            ? "No change from the prior week."
            : `${Math.abs(change)} percent ${change > 0 ? "higher" : "lower"} than the prior week.`
        }`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={summary}
      style={[
        styles.card,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.border,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            style={[styles.title, { color: palette.textPrimary }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        </View>
        {points.length > 1 ? (
          <View
            style={[
              styles.pill,
              {
                backgroundColor:
                  change < 0 ? palette.warningSoft : palette.successSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.pillText,
                { color: change < 0 ? palette.warning : palette.success },
              ]}
            >
              {change > 0 ? "+" : ""}
              {change}% vs prev
            </Text>
          </View>
        ) : null}
      </View>

      {points.length === 0 ? (
        <Text style={[styles.empty, { color: palette.textMuted }]}>
          Trend data will appear after reports arrive.
        </Text>
      ) : (
        <View style={styles.chart}>
          {points.map((point, index) => {
            const height =
              max > 0 ? Math.max(10, Math.round((point.total / max) * 76)) : 10;
            const latestPoint = index === points.length - 1;
            return (
              <View key={point.weekOf} style={styles.column}>
                <Text style={[styles.total, { color: palette.textMuted }]}>
                  {point.total.toLocaleString()}
                </Text>
                <View
                  style={[
                    styles.barTrack,
                    { backgroundColor: palette.barTrack },
                  ]}
                >
                  <View
                    style={[
                      styles.bar,
                      {
                        height,
                        backgroundColor: latestPoint
                          ? palette.barLatest
                          : palette.barFill,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.label,
                    {
                      color: latestPoint
                        ? palette.textPrimary
                        : palette.textMuted,
                      fontFamily: latestPoint ? fonts.bold : fonts.medium,
                    },
                  ]}
                >
                  {point.weekLabel}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 14,
    ...shadow.soft,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
  },
  pill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  pillText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    fontVariant: ["tabular-nums"],
  },
  chart: {
    height: 112,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  column: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },
  total: {
    fontFamily: fonts.semibold,
    fontSize: 9.5,
    fontVariant: ["tabular-nums"],
    marginBottom: 4,
  },
  barTrack: {
    width: "76%",
    height: 76,
    borderRadius: 6,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  bar: {
    width: "100%",
    borderRadius: 6,
  },
  label: {
    fontSize: 10,
    marginTop: 5,
    fontVariant: ["tabular-nums"],
  },
  empty: {
    ...typography.footnote,
    textAlign: "center",
    paddingVertical: spacing.lg,
  },
});
