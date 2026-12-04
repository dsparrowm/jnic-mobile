import { Redirect, Tabs } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { canAccessPeople, isAdmin, isLeadPastor } from "@/src/lib/auth";
import { useAuth } from "@/src/lib/session";
import { HqTabBar } from "@/src/components/hq-tab-bar";
import { useTheme } from "@/src/theme/theme-context";

export default function TabsLayout() {
  const { user, loading } = useAuth();
  const { palette } = useTheme();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: palette.bgBase,
        }}
      >
        <ActivityIndicator color={palette.goldText} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  const admin = isAdmin(user);
  const leadPastor = isLeadPastor(user);
  const people = canAccessPeople(user);

  // Least-privilege tab model:
  // · pastors/members: Home, Reports, Library, Profile
  // · personnel officers additionally get People
  // · Admin gets People + Org instead of Library
  // · Senior/Resident Pastor gets Approvals + Summaries
  const allowed = [
    "index",
    "weekly",
    ...(people ? ["pastors"] : []),
    ...(admin ? ["org"] : []),
    ...(leadPastor ? ["approvals", "summaries"] : []),
    ...(!admin && !leadPastor ? ["library"] : []),
    "profile",
  ];

  return (
    <Tabs
      backBehavior="initialRoute"
      tabBar={(props) => <HqTabBar {...props} allowed={allowed} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="weekly" options={{ title: "Reports" }} />
      <Tabs.Screen
        name="library"
        options={{ title: "Library", href: !admin && !leadPastor ? "/library" : null }}
      />
      <Tabs.Screen
        name="pastors"
        options={{
          title: "People",
          href: people ? "/pastors" : null,
        }}
      />
      <Tabs.Screen
        name="org"
        options={{ title: "Org", href: admin ? "/org" : null }}
      />
      <Tabs.Screen
        name="approvals"
        options={{ title: "Approve", href: leadPastor ? "/approvals" : null }}
      />
      <Tabs.Screen
        name="summaries"
        options={{ title: "Summaries", href: leadPastor ? "/summaries" : null }}
      />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
