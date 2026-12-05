import Constants from "expo-constants";
import {
  Role,
  UserStatus,
  type FeedbackListResponse,
  type FeedbackRecord,
  type HqDashboardResponse,
  type PastorDashboardResponse,
  type DistrictSummaryResponse,
  type NationalSummaryResponse,
  type NotificationListResponse,
  type RegionSummaryResponse,
  type StateSummaryResponse,
  type WeeklyReportInput,
  type WeeklyReportListResponse,
  type WeeklyReportRecord,
  type ZoneSummaryResponse,
} from "@repo/types";
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  saveSession,
} from "./auth";
import { emitSessionExpired } from "./session-events";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  "https://jnic-management.onrender.com";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  role: Role;
  status: string;
  hrPersonnel?: boolean;
  stateId: string | null;
  zoneId: string | null;
  branchId: string | null;
  regionId?: string | null;
  districtId?: string | null;
  stateName?: string | null;
  zoneName?: string | null;
  districtName?: string | null;
  branchName?: string | null;
  regionName?: string | null;
  directorate?: {
    directorateId: string;
    directorateName: string;
    office: string;
    deskId: string | null;
    deskName: string | null;
  } | null;
  hrAccess?: {
    personnel: boolean;
    welfare: boolean;
    discipline: boolean;
    appraisals: boolean;
  } | null;
  profilePicUrl?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  status: string;
  hrPersonnel?: boolean;
  profilePicUrl: string | null;
  stateId: string | null;
  zoneId: string | null;
  branchId: string | null;
  regionId?: string | null;
  districtId?: string | null;
  stateName?: string | null;
  zoneName?: string | null;
  branchName?: string | null;
  regionName?: string | null;
  districtName?: string | null;
  directorate?: AuthUser["directorate"];
  hrAccess?: AuthUser["hrAccess"];
  onboardingTokenExpiry: string | null;
  createdAt: string;
}

export interface PastorOrgRef {
  id: string;
  name: string;
}

export interface PastorRecord {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  status: string;
  profilePicUrl: string | null;
  createdAt: string;
  region: PastorOrgRef | null;
  state: PastorOrgRef | null;
  zone: PastorOrgRef | null;
  district: PastorOrgRef | null;
  branch: PastorOrgRef | null;
  directorate: {
    directorateId: string;
    directorateName: string;
    office: string;
    deskId: string | null;
    deskName: string | null;
  } | null;
}

export interface PastorListSummary {
  total: number;
  active: number;
  pending: number;
  deactivated: number;
}

export interface AppraisalSubject {
  id: string;
  name: string;
  role: Role;
  title: string | null;
}

export interface PastorListResponse {
  items: PastorRecord[];
  total: number;
  page: number;
  perPage: number;
  summary: PastorListSummary;
}

export interface PastorFilters {
  search?: string;
  stateId?: string;
  zoneId?: string;
  branchId?: string;
  role?: Role;
  status?: UserStatus | string;
  page?: number;
  perPage?: number;
}

export interface OrgPastorRef {
  id: string;
  name: string;
  profilePicUrl: string | null;
}

export interface OrgBranch {
  id: string;
  name: string;
  zoneId: string | null;
  districtId: string | null;
  stateId?: string;
  address: string | null;
  pastor?: OrgPastorRef | null;
}

export interface OrgDistrict {
  id: string;
  name: string;
  zoneId: string;
  pastor?: OrgPastorRef | null;
  branches: OrgBranch[];
}

export interface OrgZone {
  id: string;
  name: string;
  stateId: string;
  pastor?: OrgPastorRef | null;
  districts: OrgDistrict[];
  branches: OrgBranch[];
}

export interface OrgState {
  id: string;
  name: string;
  regionId: string | null;
  pastor?: OrgPastorRef | null;
  zones: OrgZone[];
  branches?: OrgBranch[];
}

export interface OrgRegion {
  id: string;
  name: string;
  pastor?: OrgPastorRef | null;
  states: OrgState[];
}

export interface ReportTemplateField {
  key: string;
  label: string;
  type: "text" | "textarea" | "number";
}

export interface MyReportTemplate {
  id: string;
  code: string;
  name: string;
  level: "UNIT" | "DESK" | "DIRECTORATE" | "COUNCIL";
  cadence: "WEEKLY" | "MONTHLY" | "QUARTERLY" | "ANNUAL";
  dueDay: number | null;
  fields: ReportTemplateField[];
  directorate: { id: string; name: string };
  scopes: {
    serviceUnitId?: string;
    deskId?: string;
    label: string;
    unitName?: string;
    branchName?: string;
    branchAddress?: string | null;
    stateName?: string;
  }[];
}

export interface TemplateReportReviewRecord {
  id: string;
  action: "REVIEWED" | "RETURNED" | "RESUBMITTED";
  note: string | null;
  createdAt: string;
  actor: { id: string; name: string; role: string };
}

export interface TemplateReportRecord {
  id: string;
  templateId: string;
  periodKey: string;
  status: string;
  data: Record<string, unknown>;
  createdAt: string;
  template: {
    code: string;
    name: string;
    level?: "UNIT" | "DESK" | "DIRECTORATE" | "COUNCIL";
    fields?: ReportTemplateField[];
    directorate: { name: string };
  };
  desk?: { id: string; name: string } | null;
  serviceUnit?: {
    unitType: { name: string };
    branch: { name: string };
  } | null;
  submittedBy?: { id: string; name: string; role: string };
  reviews?: TemplateReportReviewRecord[];
  actionable?: boolean;
  reviewerSeat?: "DESK" | "DIRECTORATE" | "RESIDENT" | "SENIOR" | null;
  canCorrect?: boolean;
}

export interface PersonnelMoveRecord {
  id: string;
  kind: "TERRITORY" | "SEAT" | "UNIT" | "STATUS";
  summary: string;
  note: string | null;
  actor: { id: string; name: string };
  createdAt: string;
}

export interface PersonnelCaseRecord {
  id: string;
  kind: "WELFARE" | "DISCIPLINE";
  status: "OPEN" | "RESOLVED" | "CLOSED";
  subject: { id: string; name: string; role: string } | null;
  openedBy: { id: string; name: string };
  title: string;
  detail: string | null;
  resolution: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface PersonnelCaseCounts {
  kind: string;
  year: number;
  month: number;
  opened: number;
  closed: number;
  openNow: number;
}

export interface CaseRegisters {
  welfare: boolean;
  discipline: boolean;
}

export interface PersonnelAppraisalRecord {
  id: string;
  period: "MID_YEAR" | "YEAR_END";
  year: number;
  subject: { id: string; name: string; role: string };
  reviewer: { id: string; name: string };
  score: number | null;
  strengths: string | null;
  development: string | null;
  recommendation: string | null;
  submitted: boolean;
  createdAt: string;
}

export interface AppraisalCounts {
  year: number;
  period: string | null;
  total: number;
  submitted: number;
}

export interface ServiceUnitRecord {
  id: string;
  branch: { id: string; name: string };
  unitType: { id: string; name: string };
  directorate: { id: string; name: string };
  coordinator: { id: string; name: string } | null;
}

export interface DirectorateRecord {
  id: string;
  key: string;
  name: string;
  mandate: string | null;
  deskCount: number;
  unitTypeCount: number;
  memberCount: number;
  leadership: {
    director: { id: string; name: string } | null;
    deputyDirector: { id: string; name: string } | null;
    secretary: { id: string; name: string } | null;
  };
}

export interface DirectorateDesk {
  id: string;
  name: string;
  duties: string[];
}

export interface DirectorateMember {
  id: string;
  office: string;
  deskId: string | null;
  agreedWeeklyHours: number | null;
  termYears: number | null;
  isActive: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    status: string;
    title: string | null;
    profilePicUrl: string | null;
    branch: { id: string; name: string } | null;
  };
}

export interface DirectorateDetail {
  id: string;
  key: string;
  name: string;
  mandate: string | null;
  desks: DirectorateDesk[];
  branchUnits: { id: string; name: string }[];
  members: DirectorateMember[];
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: string;
  branch?: { id: string; name: string } | null;
  branchName?: string | null;
}

export interface OrgTreeResponse {
  regions: OrgRegion[];
  unassignedStates: OrgState[];
}

export interface MonthlySummaryFiling {
  newChurches: number;
  newMembers?: number;
  outreachNote?: string | null;
  pastorTransfers?: number;
  pastorVacancies?: number;
  personnelNote?: string | null;
  welfareCasesOpen?: number;
  welfareCasesResolved?: number;
  welfareNote: string | null;
  challengesNote?: string | null;
  supportRequestNote?: string | null;
  sensitiveNote?: string | null;
  plansNote: string | null;
  filedAt: string | null;
  filedByName: string | null;
}

export interface MonthlySummaryRecord {
  id: string;
  month: number;
  year: number;
  scopeType: string;
  scopeId: string | null;
  scopeName?: string;
  scopeRelation?: "own" | "incoming";
  status: string;
  returnNote?: string | null;
  returnedAt?: string | null;
  totals?: Record<string, unknown>;
  coverage?: { branchesReporting: number; branchesTotal: number; weeklyReports: number };
  reportingRate?: number | null;
  filing?: MonthlySummaryFiling;
  createdAt?: string;
  updatedAt?: string;
}

export interface QuarterlyCouncilResponse {
  quarter: number;
  year: number;
  label: string;
  months: Array<{
    month: number;
    monthLabel: string;
    totals: Record<string, unknown>;
    filing: {
      filed: boolean;
      filedByName: string | null;
      filedAt: string | null;
      newChurches: number;
      welfareNote: string | null;
      plansNote: string | null;
    };
    status: string;
  }>;
  totals: Record<string, unknown>;
  territoryFilings: Array<{
    scopeType: string;
    scopeId: string;
    scopeName: string;
    filed: boolean;
    filedByName: string | null;
    filedAt: string | null;
    status: string;
  }>;
  directorateReports: Array<{
    directorateId: string;
    name: string;
    submitted: number;
    reviewed: number;
  }>;
}


export type EscalationStatus = "OPEN" | "ACKNOWLEDGED" | "ESCALATED" | "RESOLVED" | "CLOSED";

export interface TerritorialEscalationRecord {
  id: string;
  kind: "PASTORAL_ISSUE" | "PRAYER_SUPPORT";
  status: EscalationStatus;
  content: string;
  currentScopeType: string;
  currentScopeId: string;
  actionable: boolean;
  report: { id: string; weekOf: string; serviceDate: string };
  branch: {
    id: string;
    name: string;
    districtName: string | null;
    zoneName: string | null;
    stateName: string | null;
  };
  acknowledgedByName: string | null;
  acknowledgedAt: string | null;
  resolutionNote: string | null;
  resolvedByName: string | null;
  resolvedAt: string | null;
  closureNote: string | null;
  closedByName: string | null;
  closedAt: string | null;
  escalationNote: string | null;
  escalatedByName: string | null;
  escalatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TerritorialEscalationListResponse {
  items: TerritorialEscalationRecord[];
  counts: { open: number; resolved: number };
}



export type ReportingFollowupStatus = "DUE" | "LATE" | "ESCALATED" | "ACKNOWLEDGED" | "CLOSED";
export type ReportingCycleType = "WEEKLY_B1" | "MONTHLY_B4";

export interface ReportingFollowupRecord {
  id: string;
  cycleType: ReportingCycleType;
  status: ReportingFollowupStatus;
  subjectScopeType: string;
  subjectScopeId: string;
  subjectLabel: string;
  periodKey: string;
  dueAt: string;
  lateAfter: string;
  ownerScopeType: string;
  ownerScopeId: string;
  ownerLabel: string;
  actionable: boolean;
  acknowledgedByName: string | null;
  acknowledgedAt: string | null;
  escalatedByName: string | null;
  escalatedAt: string | null;
  escalationNote: string | null;
  closureReason: "FILED" | "MANUAL" | null;
  closureNote: string | null;
  closedByName: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReportingFollowupListResponse {
  items: ReportingFollowupRecord[];
  counts: { open: number; late: number };
}



export type CouncilActionKind = "DECISION" | "RESOLUTION" | "FOLLOW_UP";
export type CouncilActionStatus = "OPEN" | "IN_PROGRESS" | "COMPLETED";

export interface CouncilActionRecord {
  id: string;
  kind: CouncilActionKind;
  title: string;
  details: string | null;
  owner: { id: string; name: string; role: Role };
  dueDate: string;
  status: CouncilActionStatus;
  completionNote: string | null;
  completedByName: string | null;
  completedAt: string | null;
  createdByName: string;
  createdAt: string;
  canUpdate: boolean;
}

export interface CouncilWorkflowResponse {
  quarter: number;
  year: number;
  canManage: boolean;
  meeting: {
    id: string;
    minutes: string | null;
    createdByName: string;
    updatedAt: string;
  } | null;
  actions: CouncilActionRecord[];
}

export interface CouncilOwnerRecord {
  id: string;
  name: string;
  role: Role;
  office: string | null;
  directorateName: string | null;
}



export interface AnnualConsolidationMonth {
  month: number;
  monthLabel: string;
  attendance: number;
  visitors: number;
  converts: number;
  income: number;
  newChurches: number;
  newMembers: number;
  pastorTransfers: number;
  pastorVacancies: number;
  welfareCasesOpen: number;
  welfareCasesResolved: number;
  filed: boolean;
  filedByName: string | null;
  hasApprovedData: boolean;
}

export interface AnnualConsolidationResponse {
  year: number;
  label: string;
  scopeType: string;
  scopeId: string;
  scopeName: string;
  currency: string;
  generatedAt: string;
  totals: {
    attendance: number;
    visitors: number;
    converts: number;
    income: number;
    newChurches: number;
    newMembers: number;
    pastorTransfers: number;
    pastorVacancies: number;
    welfareCasesOpen: number;
    welfareCasesResolved: number;
  };
  quarters: Array<{
    quarter: number;
    label: string;
    attendance: number;
    visitors: number;
    converts: number;
    income: number;
    newChurches: number;
    monthsFiled: number;
    monthsDue: number;
  }>;
  months: AnnualConsolidationMonth[];
  compliance: {
    monthsDue: number;
    monthsWithApprovedData: number;
    monthsFiled: number;
    filingRate: number | null;
  };
}

export interface MonthlySummaryPendingResponse {
  items: MonthlySummaryRecord[];
}

export interface MonthlySummaryListResponse {
  month: number;
  year: number;
  items: MonthlySummaryRecord[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

class NetworkTimeoutError extends Error {
  constructor() {
    super("Network request timed out");
    this.name = "NetworkTimeoutError";
  }
}

function formatApiErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const message = (body as { message?: string | string[] }).message;
  if (Array.isArray(message)) return message.join(", ");
  if (typeof message === "string" && message.trim()) return message;
  return fallback;
}

function decodeBase64(input: string): string {
  // atob is available in React Native Hermes / Expo
  if (typeof atob === "function") {
    return atob(input);
  }
  // Fallback for unusual runtimes
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
  let str = input.replace(/=+$/, "");
  let output = "";
  for (let bc = 0, bs = 0, buffer, i = 0; (buffer = str.charAt(i++)); ) {
    const idx = chars.indexOf(buffer);
    if (idx === -1) break;
    bs = bc % 4 ? bs * 64 + idx : idx;
    if (bc++ % 4) {
      output += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6)));
    }
  }
  return output;
}

function shouldRefreshAccessToken(token: string, skewSeconds = 300): boolean {
  try {
    const payload = JSON.parse(
      decodeBase64(token.split(".")[1] ?? ""),
    ) as { exp?: number };
    if (!payload.exp) return false;
    return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
  } catch {
    return true;
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function expireSession(): Promise<void> {
  await clearSession();
  emitSessionExpired();
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return null;
    try {
      const session = await rawRequest<AuthResponse>("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      });
      await saveSession(session);
      return session.accessToken;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await expireSession();
        return null;
      }
      throw err;
    }
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

async function resolveAccessToken(
  explicitToken?: string | null,
): Promise<string | null> {
  const token = explicitToken ?? (await getAccessToken());
  if (!token) return null;
  if (!shouldRefreshAccessToken(token)) return token;
  return refreshAccessToken();
}

function isPublicApiPath(path: string): boolean {
  if (path.startsWith("/auth/")) return true;
  if (path.startsWith("/onboarding/validate/")) return true;
  if (path === "/onboarding/complete") return true;
  return false;
}

const NETWORK_TIMEOUT_MS = 15000;
const GET_RETRY_DELAYS_MS = [600, 1400, 3000];

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithNetworkTimeout(
  input: string,
  options: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const callerSignal = options.signal ?? null;
  let timedOut = false;

  const abortFromCaller = () => controller.abort();
  if (callerSignal?.aborted) {
    controller.abort();
  } else {
    callerSignal?.addEventListener("abort", abortFromCaller, { once: true });
  }

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, NETWORK_TIMEOUT_MS);

  try {
    return await fetch(input, { ...options, signal: controller.signal });
  } catch (err) {
    if (timedOut && !callerSignal?.aborted) throw new NetworkTimeoutError();
    throw err;
  } finally {
    clearTimeout(timeout);
    callerSignal?.removeEventListener("abort", abortFromCaller);
  }
}

function isIdempotentMethod(method: string): boolean {
  return method === "GET" || method === "HEAD";
}

function shouldRetryRequest(path: string, method: string): boolean {
  return isIdempotentMethod(method) || path === "/auth/login";
}

async function rawRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const method = (options.method ?? "GET").toUpperCase();
  const maxAttempts = shouldRetryRequest(path, method)
    ? GET_RETRY_DELAYS_MS.length + 1
    : 1;
  let sawTimeout = false;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await fetchWithNetworkTimeout(`${API_URL}${path}`, {
        ...options,
        headers,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(formatApiErrorMessage(body, res.statusText), res.status);
      }
      if (res.status === 204) return undefined as T;
      return (await res.json()) as T;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if (err instanceof Error && err.name === "AbortError") throw err;
      if (options.signal?.aborted) throw err;
      if (err instanceof NetworkTimeoutError) sawTimeout = true;
      if (attempt < maxAttempts) {
        await wait(GET_RETRY_DELAYS_MS[attempt - 1]);
        continue;
      }
      throw new ApiError(
        sawTimeout
          ? "The server is taking too long to respond. It may be waking up — please try again shortly."
          : "Can't reach the server. Check your internet connection and try again.",
        0,
      );
    }
  }

  throw new ApiError(
    "Can't reach the server. Check your internet connection and try again.",
    0,
  );
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
  retried = false,
): Promise<T> {
  const isPublic = isPublicApiPath(path);
  const accessToken = isPublic ? (token ?? null) : await resolveAccessToken(token);

  if (!isPublic && !accessToken) {
    await expireSession();
    throw new ApiError("Session expired. Please sign in again.", 401);
  }

  try {
    return await rawRequest<T>(path, options, accessToken);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && !retried && !isPublic) {
      const nextToken = await refreshAccessToken();
      if (nextToken) {
        return request<T>(path, options, nextToken, true);
      }
      await expireSession();
      throw new ApiError("Session expired. Please sign in again.", 401);
    }
    throw err;
  }
}

/** Refresh tokens on app launch or resume. Keeps cached user when offline. */
export async function restoreSession(): Promise<AuthUser | null> {
  const refreshToken = await getRefreshToken();
  const stored = await getStoredUser();
  if (!refreshToken || !stored) return null;

  const accessToken = await getAccessToken();
  if (accessToken && !shouldRefreshAccessToken(accessToken)) {
    return stored;
  }

  try {
    const session = await rawRequest<AuthResponse>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
    await saveSession(session);
    return session.user;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      await expireSession();
      return null;
    }
    return stored;
  }
}

export const api = {
  getApiUrl: () => API_URL,

  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  validateOnboarding: (token: string) =>
    request<{
      valid: boolean;
      email: string;
      name: string;
      expiresAt: string;
    }>(`/onboarding/validate/${encodeURIComponent(token.trim())}`),

  completeOnboarding: (token: string, password: string) =>
    request<AuthResponse>("/onboarding/complete", {
      method: "POST",
      body: JSON.stringify({ token: token.trim(), password }),
    }),

  refresh: (refreshToken: string) =>
    request<AuthResponse>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    }),

  logout: (refreshToken: string) =>
    request<void>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    }),

  getMe: () => request<UserRecord>("/users/me"),

  presignProfilePicture: (data: {
    contentType: "image/jpeg" | "image/png";
    fileSize: number;
  }) =>
    request<{
      uploadUrl: string;
      key: string;
      publicUrl: string;
      expiresIn: number;
      apiKey: string;
      timestamp: number;
      signature: string;
    }>("/files/profile-picture/presign", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateProfilePicture: (data: { key: string }) =>
    request<UserRecord>("/users/me/profile-picture", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  getHqDashboard: (
    weekOf: string,
    weeks = 6,
    signal?: AbortSignal,
  ) => {
    const params = new URLSearchParams({
      weekOf,
      weeks: String(weeks),
    });
    return request<HqDashboardResponse>(
      `/dashboard/hq?${params.toString()}`,
      { signal },
    );
  },

  getPastorDashboard: (
    weekOf: string,
    weeks = 6,
    signal?: AbortSignal,
  ) => {
    const params = new URLSearchParams({
      weekOf,
      weeks: String(weeks),
    });
    return request<PastorDashboardResponse>(
      `/dashboard/pastor?${params.toString()}`,
      { signal },
    );
  },

  listPastors: (filters: PastorFilters = {}) => {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.stateId) params.set("stateId", filters.stateId);
    if (filters.zoneId) params.set("zoneId", filters.zoneId);
    if (filters.branchId) params.set("branchId", filters.branchId);
    if (filters.role) params.set("role", filters.role);
    if (filters.status) params.set("status", filters.status);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.perPage) params.set("perPage", String(filters.perPage));
    const qs = params.toString();
    return request<PastorListResponse>(`/users/pastors${qs ? `?${qs}` : ""}`);
  },

  createOnboardingUser: (data: {
    name: string;
    email: string;
    phone?: string;
    role: Role;
    regionId?: string;
    stateId?: string;
    zoneId?: string;
    districtId?: string;
    branchId?: string;
    directorateId?: string;
    deskId?: string;
    office?: string;
    serviceUnitId?: string;
  }) =>
    request<UserRecord>("/onboarding/users", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  resendOnboarding: (userId: string) =>
    request<UserRecord>(`/onboarding/users/${userId}/resend`, {
      method: "POST",
    }),

  deactivateUser: (userId: string) =>
    request<UserRecord>(`/users/${userId}/deactivate`, { method: "PATCH" }),

  reassignUser: (
    userId: string,
    data: {
      role?: Role;
      stateId?: string | null;
      regionId?: string | null;
      zoneId?: string | null;
      districtId?: string | null;
      branchId?: string | null;
      note?: string;
    },
  ) =>
    request<UserRecord>(`/users/${userId}/reassign`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  listUserMoves: (userId: string) =>
    request<PersonnelMoveRecord[]>(`/users/${userId}/moves`),

  myCaseRegisters: () => request<CaseRegisters>("/cases/my-registers"),

  listCases: (filters: { kind?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (filters.kind) params.set("kind", filters.kind);
    if (filters.status) params.set("status", filters.status);
    const qs = params.toString();
    return request<PersonnelCaseRecord[]>(`/cases${qs ? `?${qs}` : ""}`);
  },

  createCase: (data: {
    kind: string;
    subjectId?: string;
    title: string;
    detail?: string;
  }) =>
    request<PersonnelCaseRecord>("/cases", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateCase: (
    id: string,
    data: {
      status?: string;
      title?: string;
      detail?: string;
      resolution?: string | null;
    },
  ) =>
    request<PersonnelCaseRecord>(`/cases/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  caseCounts: (kind: string, year: number, month: number) =>
    request<PersonnelCaseCounts>(
      `/cases/counts?kind=${kind}&year=${year}&month=${month}`,
    ),

  myAppraisalAccess: () =>
    request<{ appraisals: boolean }>("/appraisals/my-access"),

  listAppraisals: (filters: {
    period?: string;
    year?: number;
    subjectId?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters.period) params.set("period", filters.period);
    if (filters.year) params.set("year", String(filters.year));
    if (filters.subjectId) params.set("subjectId", filters.subjectId);
    const qs = params.toString();
    return request<PersonnelAppraisalRecord[]>(
      `/appraisals${qs ? `?${qs}` : ""}`,
    );
  },

  upsertAppraisal: (data: {
    subjectId: string;
    period: string;
    year: number;
    score?: number | null;
    strengths?: string;
    development?: string;
    recommendation?: string;
    submitted?: boolean;
  }) =>
    request<PersonnelAppraisalRecord>("/appraisals", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateAppraisal: (
    id: string,
    data: {
      score?: number | null;
      strengths?: string;
      development?: string;
      recommendation?: string;
      submitted?: boolean;
    },
  ) =>
    request<PersonnelAppraisalRecord>(`/appraisals/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  appraisalCounts: (year: number, period?: string) =>
    request<AppraisalCounts>(
      `/appraisals/counts?year=${year}${period ? `&period=${period}` : ""}`,
    ),

  appraisalSubjects: () =>
    request<AppraisalSubject[]>("/appraisals/subjects"),

  getOrgTree: () => request<OrgTreeResponse>("/org/tree"),
  listMyReportTemplates: () =>
    request<MyReportTemplate[]>("/report-templates/mine"),
  listTemplateReviewQueue: () =>
    request<TemplateReportRecord[]>("/report-templates/review-queue"),
  listMyTemplateReports: () =>
    request<TemplateReportRecord[]>("/report-templates/reports"),
  submitTemplateReport: (
    templateId: string,
    body: {
      periodKey: string;
      scope: { serviceUnitId?: string; deskId?: string };
      data: Record<string, unknown>;
    },
  ) =>
    request<TemplateReportRecord>(`/report-templates/${templateId}/submit`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getTemplateReport: (reportId: string) =>
    request<TemplateReportRecord>(`/report-templates/reports/${reportId}`),
  reviewTemplateReport: (
    reportId: string,
    input: { action: "REVIEW" | "RETURN"; note?: string },
  ) =>
    request<TemplateReportRecord>(`/report-templates/reports/${reportId}/review`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  resubmitTemplateReport: (reportId: string, data: Record<string, unknown>) =>
    request<TemplateReportRecord>(`/report-templates/reports/${reportId}/resubmit`, {
      method: "POST",
      body: JSON.stringify({ data }),
    }),
  listServiceUnits: (branchId: string) =>
    request<ServiceUnitRecord[]>(
      `/directorates/units?branchId=${encodeURIComponent(branchId)}`,
    ),

  listAllServiceUnits: () =>
    request<ServiceUnitRecord[]>("/directorates/units"),

  listDirectorates: () => request<DirectorateRecord[]>("/directorates"),

  getDirectorate: (id: string) =>
    request<DirectorateDetail>(`/directorates/${encodeURIComponent(id)}`),

  listAdminUsers: () => request<AdminUserRecord[]>("/users"),

  upsertDirectorateAssignment: (
    directorateId: string,
    data: {
      userId: string;
      office: string;
      deskId?: string;
      agreedWeeklyHours?: number;
      termYears?: number;
      note?: string;
    },
  ) =>
    request<unknown>(
      `/directorates/${encodeURIComponent(directorateId)}/assignments`,
      { method: "POST", body: JSON.stringify(data) },
    ),

  transferDirectorateAssignment: (
    directorateId: string,
    data: {
      userId: string;
      office: string;
      deskId?: string;
      agreedWeeklyHours?: number;
      termYears?: number;
      note?: string;
    },
  ) =>
    request<unknown>(
      `/directorates/${encodeURIComponent(directorateId)}/assignments/transfer`,
      { method: "POST", body: JSON.stringify(data) },
    ),

  removeDirectorateAssignment: (assignmentId: string) =>
    request<unknown>(
      `/directorates/assignments/${encodeURIComponent(assignmentId)}`,
      { method: "DELETE" },
    ),

  setServiceUnitCoordinator: (
    unitId: string,
    coordinatorId: string | null,
    note?: string,
  ) =>
    request<unknown>(`/directorates/units/${encodeURIComponent(unitId)}`, {
      method: "PATCH",
      body: JSON.stringify({ coordinatorId, note }),
    }),

  createRegion: (data: { name: string }) =>
    request<OrgRegion>("/org/regions", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  createState: (data: { name: string; regionId?: string }) =>
    request<OrgState>("/org/states", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateState: (id: string, data: { regionId?: string | null }) =>
    request<OrgState>(`/org/states/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  createDistrict: (data: { name: string; zoneId: string }) =>
    request<OrgDistrict>("/org/districts", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  createZone: (data: { name: string; stateId: string }) =>
    request<OrgZone>("/org/zones", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  createBranch: (data: {
    name: string;
    stateId: string;
    zoneId?: string;
    districtId?: string;
    address?: string;
  }) =>
    request<OrgBranch>("/org/branches", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  listPendingMonthlyApprovals: () =>
    request<MonthlySummaryPendingResponse>("/summaries/monthly/pending-approval"),

  approveMonthlySummary: (id: string) =>
    request<{ id: string; status: string }>(`/summaries/monthly/${id}/approve`, {
      method: "POST",
    }),

  returnMonthlySummary: (id: string, note?: string) =>
    request<{ id: string; status: string }>(`/summaries/monthly/${id}/return`, {
      method: "POST",
      body: JSON.stringify({ note }),
    }),
  fileMonthlySummary: (
    id: string,
    body: {
      newChurches?: number;
      newMembers?: number;
      outreachNote?: string;
      pastorTransfers?: number;
      pastorVacancies?: number;
      personnelNote?: string;
      welfareCasesOpen?: number;
      welfareCasesResolved?: number;
      welfareNote?: string;
      challengesNote?: string;
      supportRequestNote?: string;
      sensitiveNote?: string;
      plansNote?: string;
    },
  ) =>
    request<{ id: string; status: string }>(`/summaries/monthly/${id}/file`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getAnnualConsolidation: (year: number) =>
    request<AnnualConsolidationResponse>(`/summaries/annual?year=${year}`),
  getQuarterlyCouncil: (quarter: number, year: number) =>
    request<QuarterlyCouncilResponse>(
      `/summaries/quarterly?quarter=${quarter}&year=${year}`,
    ),
  listEscalations: (status?: EscalationStatus) =>
    request<TerritorialEscalationListResponse>(
      `/escalations${status ? `?status=${status}` : ""}`,
    ),
  acknowledgeEscalation: (id: string) =>
    request<TerritorialEscalationRecord>(`/escalations/${id}/acknowledge`, { method: "POST" }),
  resolveEscalation: (id: string, resolutionNote: string) =>
    request<TerritorialEscalationRecord>(`/escalations/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify({ resolutionNote }),
    }),
  closeEscalation: (id: string, closureNote?: string) =>
    request<TerritorialEscalationRecord>(`/escalations/${id}/close`, {
      method: "POST",
      body: JSON.stringify({ closureNote }),
    }),
  escalateEscalation: (id: string, escalationNote?: string) =>
    request<TerritorialEscalationRecord>(`/escalations/${id}/escalate`, {
      method: "POST",
      body: JSON.stringify({ escalationNote }),
    }),

  listReportingFollowups: (status?: ReportingFollowupStatus) =>
    request<ReportingFollowupListResponse>(
      `/reporting-followups${status ? `?status=${status}` : ""}`,
    ),
  acknowledgeReportingFollowup: (id: string) =>
    request<ReportingFollowupRecord>(`/reporting-followups/${id}/acknowledge`, { method: "POST" }),
  closeReportingFollowup: (id: string, closureNote: string) =>
    request<ReportingFollowupRecord>(`/reporting-followups/${id}/close`, {
      method: "POST",
      body: JSON.stringify({ closureNote }),
    }),
  escalateReportingFollowup: (id: string, escalationNote?: string) =>
    request<ReportingFollowupRecord>(`/reporting-followups/${id}/escalate`, {
      method: "POST",
      body: JSON.stringify({ escalationNote }),
    }),

  getCouncilWorkflow: (quarter: number, year: number) =>
    request<CouncilWorkflowResponse>(`/council?quarter=${quarter}&year=${year}`),
  listCouncilOwners: () =>
    request<{ items: CouncilOwnerRecord[] }>("/council/owners"),
  saveCouncilMinutes: (data: { quarter: number; year: number; minutes: string }) =>
    request<CouncilWorkflowResponse>("/council/minutes", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  createCouncilAction: (data: {
    quarter: number;
    year: number;
    kind: CouncilActionKind;
    title: string;
    details?: string;
    ownerId: string;
    dueDate: string;
  }) =>
    request<CouncilWorkflowResponse>("/council/actions", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateCouncilAction: (
    id: string,
    data: Partial<{
      kind: CouncilActionKind;
      title: string;
      details: string;
      ownerId: string;
      dueDate: string;
      status: CouncilActionStatus;
      completionNote: string;
    }>,
  ) =>
    request<CouncilWorkflowResponse>(`/council/actions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  listMonthlySummaries: (month: number, year: number) => {
    const params = new URLSearchParams({
      month: String(month),
      year: String(year),
    });
    return request<MonthlySummaryListResponse>(
      `/summaries/monthly?${params.toString()}`,
    );
  },

  createWeeklyReport: (data: WeeklyReportInput) =>
    request<WeeklyReportRecord>("/reports/weekly", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateWeeklyReport: (id: string, data: Partial<WeeklyReportInput>) =>
    request<WeeklyReportRecord>(`/reports/weekly/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  listWeeklyReports: (
    filters: { weekOf?: string; page?: number; perPage?: number } = {},
    signal?: AbortSignal,
  ) => {
    const params = new URLSearchParams();
    if (filters.weekOf) params.set("weekOf", filters.weekOf);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.perPage) params.set("perPage", String(filters.perPage));
    const qs = params.toString();
    return request<WeeklyReportListResponse>(
      `/reports/weekly${qs ? `?${qs}` : ""}`,
      { signal },
    );
  },

  getWeeklyReport: (id: string, signal?: AbortSignal) =>
    request<WeeklyReportRecord>(`/reports/weekly/${id}`, { signal }),

  getDistrictSummary: (weekOf: string, signal?: AbortSignal) =>
    request<DistrictSummaryResponse>(
      `/reports/district/summary?weekOf=${encodeURIComponent(weekOf)}`,
      { signal },
    ),

  forwardDistrictReport: (weekOf: string) =>
    request<DistrictSummaryResponse>(
      `/reports/district/${encodeURIComponent(weekOf)}/forward`,
      { method: "POST" },
    ),

  getRegionSummary: (weekOf: string, signal?: AbortSignal) =>
    request<RegionSummaryResponse>(
      `/reports/region/summary?weekOf=${encodeURIComponent(weekOf)}`,
      { signal },
    ),

  forwardRegionReport: (weekOf: string) =>
    request<RegionSummaryResponse>(
      `/reports/region/${encodeURIComponent(weekOf)}/forward`,
      { method: "POST" },
    ),

  getZoneSummary: (weekOf: string, signal?: AbortSignal) =>
    request<ZoneSummaryResponse>(
      `/reports/zone/summary?weekOf=${encodeURIComponent(weekOf)}`,
      { signal },
    ),

  forwardZoneReport: (weekOf: string) =>
    request<ZoneSummaryResponse>(
      `/reports/zone/${encodeURIComponent(weekOf)}/forward`,
      { method: "POST" },
    ),

  getStateSummary: (weekOf: string, signal?: AbortSignal) =>
    request<StateSummaryResponse>(
      `/reports/state/summary?weekOf=${encodeURIComponent(weekOf)}`,
      { signal },
    ),

  forwardStateReport: (weekOf: string) =>
    request<StateSummaryResponse>(
      `/reports/state/${encodeURIComponent(weekOf)}/forward`,
      { method: "POST" },
    ),

  getNationalSummary: (weekOf: string, signal?: AbortSignal) =>
    request<NationalSummaryResponse>(
      `/reports/national/summary?weekOf=${encodeURIComponent(weekOf)}`,
      { signal },
    ),

  listReportFeedback: (reportId: string, signal?: AbortSignal) =>
    request<FeedbackListResponse>(`/reports/${reportId}/feedback`, { signal }),

  createReportFeedback: (
    reportId: string,
    message: string,
    replyToId?: string,
  ) =>
    request<FeedbackRecord>(`/reports/${reportId}/feedback`, {
      method: "POST",
      body: JSON.stringify({ message, ...(replyToId ? { replyToId } : {}) }),
    }),

  listNotifications: (signal?: AbortSignal) =>
    request<NotificationListResponse>("/notifications", { signal }),

  markNotificationRead: (notificationId: string) =>
    request<{ id: string; readAt: string }>(
      `/notifications/${notificationId}/read`,
      { method: "PATCH" },
    ),
};
