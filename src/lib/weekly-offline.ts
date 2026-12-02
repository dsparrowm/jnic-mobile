import { computeWeekOf, type WeeklyReportInput } from "@repo/types";
import { readJsonFile, removeJsonFile, writeJsonFile } from "./offline-storage";

export type WeeklyDraftValues = {
  serviceDate: string;
  menCount: string;
  womenCount: string;
  youthCount: string;
  childrenCount: string;
  midweekAttendance: string;
  firstTimeVisitors: string;
  newConverts: string;
  followUpVisits: string;
  unitsActive: string;
  outreachHeld: string;
  tithe: string;
  offering: string;
  other: string;
  noServiceNote: string;
  pastoralIssues: string;
  prayerRequests: string;
  nextWeekPlans: string;
};

export type WeeklyReportDraft = {
  values: WeeklyDraftValues;
  activeUnitIds: string[];
  noService: boolean;
  updatedAt: string;
};

export type WeeklyOutboxItem = {
  id: string;
  userId: string;
  branchId: string;
  weekOf: string;
  reportId: string | null;
  payload: WeeklyReportInput;
  status: "pending" | "failed";
  attempts: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
};

function draftKey(userId: string, weekOf: string): string {
  return `weekly-draft:${userId}:${weekOf}`;
}

function outboxKey(userId: string): string {
  return `weekly-outbox:${userId}`;
}

export function weeklyDraftKey(userId: string, weekOf: string): string {
  return draftKey(userId, weekOf);
}

export async function loadWeeklyReportDraft(
  userId: string,
  weekOf: string,
): Promise<WeeklyReportDraft | null> {
  return readJsonFile<WeeklyReportDraft>(draftKey(userId, weekOf));
}

export async function saveWeeklyReportDraft(
  userId: string,
  weekOf: string,
  draft: WeeklyReportDraft,
): Promise<void> {
  await writeJsonFile(draftKey(userId, weekOf), draft);
}

export async function clearWeeklyReportDraft(
  userId: string,
  weekOf: string,
): Promise<void> {
  await removeJsonFile(draftKey(userId, weekOf));
}

export async function listWeeklyOutbox(
  userId: string,
): Promise<WeeklyOutboxItem[]> {
  return (await readJsonFile<WeeklyOutboxItem[]>(outboxKey(userId))) ?? [];
}

async function writeWeeklyOutbox(
  userId: string,
  items: WeeklyOutboxItem[],
): Promise<void> {
  await writeJsonFile(outboxKey(userId), items);
}

export async function enqueueWeeklySubmission(input: {
  userId: string;
  branchId: string;
  reportId: string | null;
  payload: WeeklyReportInput;
}): Promise<WeeklyOutboxItem> {
  const now = new Date().toISOString();
  const weekOf = computeWeekOf(input.payload.serviceDate);
  const existing = await listWeeklyOutbox(input.userId);
  const item: WeeklyOutboxItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    userId: input.userId,
    branchId: input.branchId,
    weekOf,
    reportId: input.reportId,
    payload: input.payload,
    status: "pending",
    attempts: 0,
    lastError: null,
    createdAt: now,
    updatedAt: now,
  };
  const next = [
    item,
    ...existing.filter(
      (current) =>
        current.weekOf !== weekOf &&
        !(input.reportId && current.reportId === input.reportId),
    ),
  ];
  await writeWeeklyOutbox(input.userId, next);
  return item;
}

export async function updateWeeklyOutboxItem(
  userId: string,
  id: string,
  patch: Partial<WeeklyOutboxItem>,
): Promise<void> {
  const items = await listWeeklyOutbox(userId);
  await writeWeeklyOutbox(
    userId,
    items.map((item) =>
      item.id === id
        ? { ...item, ...patch, updatedAt: new Date().toISOString() }
        : item,
    ),
  );
}

export async function removeWeeklyOutboxItem(
  userId: string,
  id: string,
): Promise<void> {
  const items = await listWeeklyOutbox(userId);
  await writeWeeklyOutbox(
    userId,
    items.filter((item) => item.id !== id),
  );
}
