import NetInfo from "@react-native-community/netinfo";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import {
  listWeeklyOutbox,
  type WeeklyOutboxItem,
} from "@/src/lib/weekly-offline";
import { syncWeeklyOutboxForUser } from "@/src/lib/weekly-outbox-sync";

export function useWeeklyOutbox(userId: string | null | undefined) {
  const [items, setItems] = useState<WeeklyOutboxItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const syncingRef = useRef(false);

  const refresh = useCallback(async () => {
    if (!userId) {
      setItems([]);
      return;
    }
    setItems(await listWeeklyOutbox(userId));
  }, [userId]);

  const sync = useCallback(async () => {
    if (!userId || syncingRef.current) return undefined;
    syncingRef.current = true;
    setSyncing(true);
    try {
      const result = await syncWeeklyOutboxForUser(userId);
      await refresh();
      return result;
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [refresh, userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!userId) return;
    void sync();
  }, [sync, userId]);

  useEffect(() => {
    if (!userId) return;
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        void sync();
      }
    });
    return unsubscribe;
  }, [sync, userId]);

  useEffect(() => {
    if (!userId) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void sync();
    });
    return () => subscription.remove();
  }, [sync, userId]);

  return {
    items,
    pendingCount: items.filter((item) => item.status === "pending").length,
    failedCount: items.filter((item) => item.status === "failed").length,
    syncing,
    refresh,
    sync,
  };
}
