import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState, type AppStateStatus } from "react-native";
import {
  clearSession,
  getRefreshToken,
  getStoredUser,
  isHqUser,
  saveSession,
} from "./auth";
import { api, restoreSession, type AuthResponse, type AuthUser } from "./api";
import { onSessionExpired } from "./session-events";

type AuthState = {
  user: AuthUser | null;
  loading: boolean;
  isHq: boolean;
  signIn: (email: string, password: string) => Promise<AuthResponse>;
  adoptSession: (session: AuthResponse) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(false);

  const refreshUser = useCallback(async () => {
    try {
      const me = await api.getMe();
      const next: AuthUser = {
        id: me.id,
        email: me.email,
        name: me.name,
        phone: me.phone,
        role: me.role,
        status: me.status,
        hrPersonnel: me.hrPersonnel,
        stateId: me.stateId,
        zoneId: me.zoneId,
        branchId: me.branchId,
        regionId: me.regionId,
        districtId: me.districtId,
        stateName: me.stateName,
        zoneName: me.zoneName,
        branchName: me.branchName,
        regionName: me.regionName,
        districtName: me.districtName,
        directorate: me.directorate,
        hrAccess: me.hrAccess,
        profilePicUrl: me.profilePicUrl,
      };
      const refreshToken = await getRefreshToken();
      const access = await import("./auth").then((m) => m.getAccessToken());
      if (access && refreshToken) {
        await saveSession({
          accessToken: access,
          refreshToken,
          user: next,
        });
      }
      if (mountedRef.current) setUser(next);
    } catch (err) {
      const stored = await getStoredUser();
      if (!stored) {
        if (mountedRef.current) setUser(null);
        return;
      }
      const { ApiError } = await import("./api");
      if (err instanceof ApiError && err.status === 401) {
        await clearSession();
        if (mountedRef.current) setUser(null);
        return;
      }
      if (mountedRef.current) setUser(stored);
    }
  }, []);

  const bootstrap = useCallback(async () => {
    const restored = await restoreSession();
    if (mountedRef.current) {
      setUser(restored);
    }
    if (restored) {
      await refreshUser();
    }
  }, [refreshUser]);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        if (!cancelled) await bootstrap();
      } finally {
        if (!cancelled && mountedRef.current) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [bootstrap]);

  useEffect(() => {
    const onAppStateChange = (state: AppStateStatus) => {
      if (state === "active") {
        void bootstrap();
      }
    };
    const sub = AppState.addEventListener("change", onAppStateChange);
    return () => sub.remove();
  }, [bootstrap]);

  useEffect(() => {
    return onSessionExpired(() => {
      if (mountedRef.current) setUser(null);
    });
  }, []);

  const adoptSession = useCallback(async (session: AuthResponse) => {
    await saveSession(session);
    if (mountedRef.current) {
      setUser(session.user);
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const session = await api.login(email.trim().toLowerCase(), password);
    await adoptSession(session);
    return session;
  }, [adoptSession]);

  const signOut = useCallback(async () => {
    const refreshToken = await getRefreshToken();
    try {
      if (refreshToken) await api.logout(refreshToken);
    } catch {
      // Still clear local session
    }
    await clearSession();
    if (mountedRef.current) setUser(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      isHq: isHqUser(user),
      signIn,
      adoptSession,
      signOut,
      refreshUser,
    }),
    [user, loading, signIn, adoptSession, signOut, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
