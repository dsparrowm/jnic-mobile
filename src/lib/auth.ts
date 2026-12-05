import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { AuthResponse, AuthUser } from "./api";
import {
  Role,
  canLeaveFeedback as canLeaveFeedbackForRole,
  canSubmitWeeklyReports,
} from "@repo/types";

const ACCESS_KEY = "jnlop_access";
const REFRESH_KEY = "jnlop_refresh";
const USER_KEY = "jnlop_user";

const webStore = {
  async getItemAsync(key: string): Promise<string | null> {
    if (typeof localStorage === "undefined") return null;
    return localStorage.getItem(key);
  },
  async setItemAsync(key: string, value: string): Promise<void> {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(key, value);
  },
  async deleteItemAsync(key: string): Promise<void> {
    if (typeof localStorage === "undefined") return;
    localStorage.removeItem(key);
  },
};

const store = Platform.OS === "web" ? webStore : SecureStore;

export async function getAccessToken(): Promise<string | null> {
  return store.getItemAsync(ACCESS_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return store.getItemAsync(REFRESH_KEY);
}

export async function getStoredUser(): Promise<AuthUser | null> {
  const raw = await store.getItemAsync(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export async function saveSession(data: AuthResponse): Promise<void> {
  await store.setItemAsync(ACCESS_KEY, data.accessToken);
  await store.setItemAsync(REFRESH_KEY, data.refreshToken);
  await store.setItemAsync(USER_KEY, JSON.stringify(data.user));
}

export async function clearSession(): Promise<void> {
  await store.deleteItemAsync(ACCESS_KEY);
  await store.deleteItemAsync(REFRESH_KEY);
  await store.deleteItemAsync(USER_KEY);
}

export function isAdmin(user: AuthUser | null): boolean {
  return user?.role === Role.ADMIN;
}

export function isLeadPastor(user: AuthUser | null): boolean {
  return user?.role === Role.SENIOR_PASTOR || user?.role === Role.RESIDENT_PASTOR;
}

export function isHqUser(user: AuthUser | null): boolean {
  return isLeadPastor(user);
}

export function isDistrictPastor(user: AuthUser | null): boolean {
  if (!user) return false;
  if (user.role === Role.DISTRICT_PASTOR) return true;
  return (
    Boolean(user.districtId) &&
    (user.role === Role.RESIDENT_PASTOR ||
      user.role === Role.REGIONAL_PASTOR ||
      user.role === Role.STATE_PASTOR ||
      user.role === Role.ZONAL_PASTOR)
  );
}

export function isRegionalPastor(user: AuthUser | null): boolean {
  if (!user) return false;
  if (user.role === Role.REGIONAL_PASTOR) return true;
  return user.role === Role.RESIDENT_PASTOR && Boolean(user.regionId);
}

export function isZonalPastor(user: AuthUser | null): boolean {
  if (!user) return false;
  if (user.role === Role.ZONAL_PASTOR) return true;
  return (
    Boolean(user.zoneId) &&
    (user.role === Role.RESIDENT_PASTOR ||
      user.role === Role.REGIONAL_PASTOR ||
      user.role === Role.STATE_PASTOR)
  );
}

export function isStatePastor(user: AuthUser | null): boolean {
  if (!user) return false;
  if (user.role === Role.STATE_PASTOR) return true;
  return (
    Boolean(user.stateId) &&
    (user.role === Role.RESIDENT_PASTOR ||
      user.role === Role.REGIONAL_PASTOR)
  );
}

export function isBranchPastor(user: AuthUser | null): boolean {
  return user?.role === Role.BRANCH_PASTOR;
}

export function canSubmitWeekly(user: AuthUser | null): boolean {
  if (!user) return false;
  return canSubmitWeeklyReports(user.role, user.branchId);
}

export function canLeaveFeedback(user: AuthUser | null): boolean {
  if (!user) return false;
  return canLeaveFeedbackForRole(user.role);
}

export type HrAccessFlags = {
  personnel: boolean;
  welfare: boolean;
  discipline: boolean;
  appraisals: boolean;
};

/** HR desk capabilities. `hrPersonnel` is only a legacy personnel fallback;
 * desk-specific access must come from the API's hrAccess flags. */
export function getHrAccess(user: AuthUser | null): HrAccessFlags {
  return {
    personnel: user?.hrAccess?.personnel ?? (user?.hrPersonnel === true),
    welfare: user?.hrAccess?.welfare ?? false,
    discipline: user?.hrAccess?.discipline ?? false,
    appraisals: user?.hrAccess?.appraisals ?? false,
  };
}

export function canAccessPeople(user: AuthUser | null): boolean {
  return isAdmin(user) || getHrAccess(user).personnel;
}

export function canAccessOrg(user: AuthUser | null): boolean {
  return isAdmin(user);
}

export function canAccessApprovals(user: AuthUser | null): boolean {
  return isLeadPastor(user);
}

export function canAccessSummaries(user: AuthUser | null): boolean {
  if (!user) return false;
  if (isHqUser(user)) return true;
  return isZonalPastor(user) || isStatePastor(user) || isRegionalPastor(user);
}

export function canAccessAnnual(user: AuthUser | null): boolean {
  if (!user || isAdmin(user)) return false;
  return isHqUser(user) || isZonalPastor(user) || isStatePastor(user) || isRegionalPastor(user);
}

export function canAccessCouncil(user: AuthUser | null): boolean {
  if (!user || isAdmin(user)) return false;
  return isHqUser(user) || isRegionalPastor(user) || user.directorate?.office === "DIRECTOR";
}

export function canAccessCases(user: AuthUser | null): boolean {
  const access = getHrAccess(user);
  return isAdmin(user) || access.welfare || access.discipline;
}

export function canAccessAppraisals(user: AuthUser | null): boolean {
  return isAdmin(user) || getHrAccess(user).appraisals;
}

export function canAccessMoves(user: AuthUser | null): boolean {
  return canAccessPeople(user);
}

export function canAccessEscalations(user: AuthUser | null): boolean {
  if (!user || isAdmin(user)) return false;
  return (
    isHqUser(user) ||
    isBranchPastor(user) ||
    isDistrictPastor(user) ||
    isZonalPastor(user) ||
    isStatePastor(user) ||
    isRegionalPastor(user)
  );
}

/** Mobile route authority. This mirrors backend authority for management
 * surfaces; API guards remain the enforcement boundary. */
export function canAccessRoute(user: AuthUser | null, pathname: string): boolean {
  if (!user) return false;
  const path = pathname.split("?")[0];
  if (path === "/pastors" || path.startsWith("/pastors/")) return canAccessPeople(user);
  if (path === "/org" || path.startsWith("/org/")) return canAccessOrg(user) || canAccessPeople(user);
  if (path === "/approvals" || path.startsWith("/approvals/")) return canAccessApprovals(user);
  if (path === "/council" || path.startsWith("/council/")) return canAccessCouncil(user);
  if (path === "/annual" || path.startsWith("/annual/")) return canAccessAnnual(user);
  if (path === "/summaries" || path.startsWith("/summaries/")) return canAccessSummaries(user);
  if (path === "/cases" || path.startsWith("/cases/")) return canAccessCases(user);
  if (path === "/appraisals" || path.startsWith("/appraisals/")) return canAccessAppraisals(user);
  if (path === "/moves" || path.startsWith("/moves/")) return canAccessMoves(user);
  if (path === "/library" || path.startsWith("/library/")) return !isAdmin(user) && !isLeadPastor(user);
  if (path === "/weekly/submit" || path.startsWith("/weekly/submit/")) return canSubmitWeekly(user);
  if (path === "/weekly/escalations" || path.startsWith("/weekly/escalations/")) return canAccessEscalations(user);
  if (path === "/weekly/reporting-followups" || path.startsWith("/weekly/reporting-followups/")) return canAccessEscalations(user);
  if (path.startsWith("/directorates/")) {
    const directorateId = decodeURIComponent(path.split("/")[2] ?? "");
    return (
      canAccessPeople(user) ||
      user.role === Role.BRANCH_PASTOR ||
      user.directorate?.directorateId === directorateId
    );
  }
  return true;
}
