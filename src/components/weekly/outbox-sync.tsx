import { useWeeklyOutbox } from "@/src/hooks/use-weekly-outbox";
import { useAuth } from "@/src/lib/session";

export function WeeklyOutboxSync() {
  const { user } = useAuth();
  useWeeklyOutbox(user?.id);
  return null;
}
