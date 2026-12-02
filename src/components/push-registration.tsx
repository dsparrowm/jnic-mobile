import { useEffect } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { api } from "@/src/lib/api";
import { captureException } from "@/src/lib/monitoring";
import { useAuth } from "@/src/lib/session";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function PushRegistration() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!user || Platform.OS === "web" || !Device.isDevice) return;
    let cancelled = false;
    void (async () => {
      try {
        const existing = await Notifications.getPermissionsAsync();
        const permissions =
          existing.status === "granted"
            ? existing
            : await Notifications.requestPermissionsAsync();
        if (permissions.status !== "granted" || cancelled) return;

        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("default", {
            name: "Reports and feedback",
            importance: Notifications.AndroidImportance.HIGH,
          });
        }

        const projectId = Constants.expoConfig?.extra?.eas?.projectId;
        const token = (
          await Notifications.getExpoPushTokenAsync(
            projectId ? { projectId } : undefined,
          )
        ).data;
        if (!cancelled) {
          await api.registerPushDevice(token, Platform.OS);
          await Notifications.setBadgeCountAsync(0).catch(() => false);
        }
      } catch (error) {
        captureException(error, { action: "register-push-device" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data as
          | { reportId?: unknown }
          | undefined;
        if (typeof data?.reportId === "string") {
          router.push(`/weekly/${data.reportId}`);
        }
      },
    );
    return () => subscription.remove();
  }, [router]);

  return null;
}
