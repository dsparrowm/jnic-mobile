import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NotificationRecord } from "@repo/types";
import { radius, spacing, typography, type ThemeColors } from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";

function formatActivityDate(value: string) {
  const date = new Date(value);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function RecentActivity({
  items,
  unreadCount,
  onItemPress,
  onSeeAllPress,
}: {
  items: NotificationRecord[];
  unreadCount: number;
  onItemPress?: (item: NotificationRecord) => void;
  onSeeAllPress?: () => void;
}) {
  const { palette, styles } = useThemedStyles(createStyles);

  return (
    <View>
      <View style={styles.header}>
        <Text style={[styles.section, { color: palette.textMuted }]}>Recent activity</Text>
        <View style={styles.headerRight}>
          {unreadCount > 0 ? (
            <Text style={[styles.unread, { color: palette.info }]}>{unreadCount} unread</Text>
          ) : null}
          {onSeeAllPress ? (
            <Pressable
              accessibilityRole="button"
              onPress={onSeeAllPress}
              hitSlop={8}
            >
              <Text style={[styles.seeAll, { color: palette.goldText }]}>See all</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: palette.bgSurface }]}>
        {items.length === 0 ? (
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: palette.bgSubtle }]}>
              <Ionicons
                name="notifications-outline"
                size={20}
                color={palette.textMuted}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>No recent activity</Text>
            <Text style={[styles.emptyBody, { color: palette.textMuted }]}>
              Feedback and report forwarding updates will appear here.
            </Text>
          </View>
        ) : (
          items.map((item, index) => {
            const row = (
              <>
                <View style={styles.timeline}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: palette.border },
                      !item.readAt && { backgroundColor: palette.gold },
                    ]}
                  />
                  {index < items.length - 1 ? (
                    <View style={[styles.line, { backgroundColor: palette.borderSubtle }]} />
                  ) : null}
                </View>
                <View style={styles.copy}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.title, { color: palette.textPrimary }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={[styles.date, { color: palette.textMuted }]}>
                      {formatActivityDate(item.createdAt)}
                    </Text>
                  </View>
                  <Text style={[styles.body, { color: palette.textMuted }]} numberOfLines={2}>
                    {item.body}
                  </Text>
                </View>
              </>
            );
            return onItemPress ? (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${item.readAt ? "" : "Unread. "}${item.title}. ${item.body}`}
                onPress={() => onItemPress(item)}
                style={({ pressed }) => [
                  styles.row,
                  index < items.length - 1 && [styles.divider, { borderBottomColor: palette.borderSubtle }],
                  pressed && { opacity: 0.85 },
                ]}
              >
                {row}
              </Pressable>
            ) : (
              <View
                key={item.id}
                accessible
                accessibilityLabel={`${item.readAt ? "" : "Unread. "}${item.title}. ${item.body}`}
                style={[
                  styles.row,
                  index < items.length - 1 && [styles.divider, { borderBottomColor: palette.borderSubtle }],
                ]}
              >
                {row}
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  seeAll: {
    ...typography.caption,
    color: palette.goldText,
    fontWeight: "700",
  },
  section: {
    ...typography.overline,
    color: palette.textMuted,
  },
  unread: {
    ...typography.caption,
    color: palette.info,
    fontWeight: "700",
  },
  card: {
    backgroundColor: palette.bgSurface,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  row: {
    minHeight: 70,
    flexDirection: "row",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
  },
  timeline: {
    width: 22,
    alignItems: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: palette.border,
    marginTop: 5,
  },
  dotUnread: {
    backgroundColor: palette.gold,
  },
  line: {
    width: 1,
    flex: 1,
    backgroundColor: palette.borderSubtle,
    marginTop: 4,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    paddingBottom: spacing.md,
  },
  titleRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  title: {
    ...typography.bodyStrong,
    flex: 1,
    color: palette.textPrimary,
  },
  date: {
    ...typography.caption,
    color: palette.textMuted,
  },
  body: {
    ...typography.caption,
    color: palette.textMuted,
    marginTop: 2,
  },
  empty: {
    alignItems: "center",
    padding: spacing.lg,
  },
  emptyIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: palette.bgSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    ...typography.bodyStrong,
    color: palette.textPrimary,
  },
  emptyBody: {
    ...typography.caption,
    color: palette.textMuted,
    textAlign: "center",
    marginTop: 2,
  },
});
