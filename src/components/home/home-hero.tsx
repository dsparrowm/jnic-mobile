import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  formatRoleShort,
  greetingName,
  timeOfDayGreeting,
} from "@/src/lib/format";
import type { AuthUser } from "@/src/lib/api";
import { isHqUser } from "@/src/lib/auth";
import { Avatar } from "@/src/components/ui";
import {
  fonts,
  layout,
  radius,
  spacing,
  typography,
  type ThemeColors,
} from "@/src/theme/tokens";
import { useThemedStyles } from "@/src/theme/theme-context";


export function HomeHero({
  user,
  weekLabel,
  topInset,
  branchName,
  location,
  tone = "navy",
  statusLine,
  trailing,
}: {
  user: AuthUser | null;
  weekLabel?: string;
  topInset: number;
  branchName?: string | null;
  location?: string | null;
  tone?: "navy" | "light";
  statusLine?: string | null;
  trailing?: ReactNode;
}) {
  const { palette, styles } = useThemedStyles(createStyles);
  const light = tone === "light";
  const name = greetingName(user);

  if (light) {
    const metaLine = [branchName ?? statusLine, location]
      .filter(Boolean)
      .join("  ·  ");

    return (
      <View style={[styles.lightHero, { paddingTop: topInset + spacing.lg }]}>
        {trailing ? (
          <View style={[styles.trailingAnchor, { top: topInset + spacing.sm }]}>
            {trailing}
          </View>
        ) : null}
        <Text style={styles.wordmark}>JNIC · HQ</Text>
        {metaLine ? (
          <Text style={styles.lightMeta} numberOfLines={1}>
            {metaLine.toUpperCase()}
          </Text>
        ) : null}
        <Text style={styles.lightGreeting} numberOfLines={1}>
          {timeOfDayGreeting()}, {name}
        </Text>
        <View style={styles.goldRule} />
      </View>
    );
  }

  return (
    <View style={[styles.hero, { paddingTop: topInset + spacing.md }]}>
      {trailing ? (
        <View style={[styles.trailingAnchor, { top: topInset + spacing.sm }]}>
          {trailing}
        </View>
      ) : null}
      <View
        style={[
          styles.identity,
          trailing ? styles.identityWithTrailing : undefined,
        ]}
      >
        <Avatar name={user?.name} imageUri={user?.profilePicUrl} size={46} />
        <View style={styles.copy}>
          <Text style={styles.greeting}>{timeOfDayGreeting()}</Text>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
        </View>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText} numberOfLines={1}>
            {user ? formatRoleShort(user.role) : "HQ"}
          </Text>
        </View>
      </View>
      <Text style={styles.week}>
        {[
          branchName ?? user?.branchName,
          weekLabel
            ? `Week ending ${weekLabel}`
            : isHqUser(user)
              ? "National operations overview"
              : "Loading this week…",
        ]
          .filter(Boolean)
          .join(" · ")}
      </Text>
    </View>
  );
}

const createStyles = (palette: ThemeColors) => StyleSheet.create({
  hero: {
    position: "relative",
    backgroundColor: palette.navy,
    paddingHorizontal: layout.screenPad,
    paddingBottom: spacing.lg,
  },
  lightHero: {
    position: "relative",
    backgroundColor: palette.bgBase,
    paddingHorizontal: layout.screenPad,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.borderSubtle,
  },
  trailingAnchor: {
    position: "absolute",
    right: layout.screenPad,
    zIndex: 1,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  identityWithTrailing: {
    paddingRight: 48,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  greeting: {
    ...typography.footnote,
    color: palette.textOnNavyMuted,
  },
  name: {
    ...typography.title2,
    color: palette.textOnNavy,
  },
  wordmark: {
    ...typography.overline,
    letterSpacing: 2.4,
    color: palette.gold,
  },
  lightGreeting: {
    fontSize: 30,
    fontWeight: "500",
    fontFamily: fonts.display,
    letterSpacing: -0.4,
    lineHeight: 38,
    color: palette.textOnNavy,
    marginTop: 4,
  },
  lightMeta: {
    ...typography.caption,
    letterSpacing: 0.6,
    color: palette.textMuted,
    marginTop: 18,
  },
  goldRule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.goldBorder,
    marginTop: spacing.lg,
  },
  roleBadge: {
    flexShrink: 0,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: palette.goldSoft,
  },
  roleText: {
    ...typography.overline,
    color: palette.goldText,
  },
  week: {
    ...typography.caption,
    color: palette.textOnNavyMuted,
    marginTop: spacing.md,
  },
});
