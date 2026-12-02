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
  acceptSession: (session: AuthResponse) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(false);
  const bootstrapIdRef = useRef(0);

  const refreshUser = useCallback(async () => {
    try {
      const me = await api.getMe();
      const next: AuthUser = {
        id: me.id,
        email: me.email,
        name: me.name,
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
    const bootstrapId = ++bootstrapIdRef.current;
    const isCurrent = () =>
      mountedRef.current && bootstrapIdRef.current === bootstrapId;
    const [stored, refreshToken] = await Promise.all([
      getStoredUser(),
      getRefreshToken(),
    ]);

    if (stored && refreshToken) {
      if (isCurrent()) setUser(stored);
      void (async () => {
        const restored = await restoreSession();
        if (!isCurrent()) return;
        setUser(restored);
        if (restored) void refreshUser();
      })();
      return;
    }

    const restored = await restoreSession();
    if (isCurrent()) {
      setUser(restored);
    }
    if (restored) {
      void refreshUser();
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

  const signIn = useCallback(async (email: string, password: string) => {
    bootstrapIdRef.current += 1;
    const session = await api.login(email.trim().toLowerCase(), password);
    await saveSession(session);
    if (mountedRef.current) {
      setUser(session.user);
    }
    return session;
  }, []);

  const acceptSession = useCallback(async (session: AuthResponse) => {
    bootstrapIdRef.current += 1;
    await saveSession(session);
    if (mountedRef.current) setUser(session.user);
  }, []);

  const signOut = useCallback(async () => {
    bootstrapIdRef.current += 1;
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
      acceptSession,
      signOut,
      refreshUser,
    }),
    [user, loading, signIn, acceptSession, signOut, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
