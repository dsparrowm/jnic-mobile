import type { WeeklyReportRecord } from "@repo/types";
import { api, ApiError } from "./api";
import {
  clearWeeklyReportDraft,
  listWeeklyOutbox,
  removeWeeklyOutboxItem,
  updateWeeklyOutboxItem,
  type WeeklyOutboxItem,
} from "./weekly-offline";

export type WeeklyOutboxSyncResult = {
  synced: number;
  remaining: number;
  offline: boolean;
};

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError
    ? err.message
    : err instanceof Error
      ? err.message
      : fallback;
}

function isNetworkOrServerRetryable(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 0 || err.status >= 500);
}

async function submitOutboxItem(
  item: WeeklyOutboxItem,
): Promise<WeeklyReportRecord> {
  if (item.reportId) {
    return api.updateWeeklyReport(item.reportId, item.payload);
  }

  try {
    return await api.createWeeklyReport(item.payload);
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 409) throw err;

    // The first attempt may have reached the server even though the response
    // was lost. Reconcile against the unique branch+week report instead of
    // creating a duplicate or discarding the user's work.
    const existing = await api.listWeeklyReports({
      weekOf: item.weekOf,
      perPage: 1,
    });
    const report = existing.items[0];
    if (!report) throw err;
    return api.updateWeeklyReport(report.id, item.payload);
  }
}

async function runWeeklyOutboxSync(
  userId: string,
): Promise<WeeklyOutboxSyncResult> {
  const items = await listWeeklyOutbox(userId);
  let synced = 0;
  let offline = false;

  for (const item of items) {
    if (item.status === "failed") continue;
    try {
      await submitOutboxItem(item);
      await removeWeeklyOutboxItem(userId, item.id);
      await clearWeeklyReportDraft(userId, item.weekOf);
      synced += 1;
    } catch (err) {
      const message = errorMessage(err, "Could not send this report yet.");
      if (isNetworkOrServerRetryable(err)) {
        await updateWeeklyOutboxItem(userId, item.id, {
          attempts: item.attempts + 1,
          lastError: message,
          status: "pending",
        });
        offline = true;
        break;
      }

      const permanent =
        err instanceof ApiError && err.status >= 400 && err.status < 500;
      await updateWeeklyOutboxItem(userId, item.id, {
        attempts: item.attempts + 1,
        lastError: message,
        status: permanent ? "failed" : "pending",
      });
      if (!permanent) {
        offline = true;
        break;
      }
    }
  }

  const remainingItems = await listWeeklyOutbox(userId);
  return { synced, remaining: remainingItems.length, offline };
}

const syncJobs = new Map<string, Promise<WeeklyOutboxSyncResult>>();

export function syncWeeklyOutboxForUser(
  userId: string,
): Promise<WeeklyOutboxSyncResult> {
  const existing = syncJobs.get(userId);
  if (existing) return existing;
  const job = runWeeklyOutboxSync(userId).finally(() => {
    syncJobs.delete(userId);
  });
  syncJobs.set(userId, job);
  return job;
}
