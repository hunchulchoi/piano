"use client";

import { createEmptyStore, createSeededStore, DemoStore, todayIso } from "@/lib/store/demo-store";
import { isRemoteDb } from "@/lib/db/config";
import {
  UnauthorizedError,
  bootstrapAuth,
  fetchMe,
  logoutRemote,
  persistMutation,
  pullStore,
  seedIfEmpty,
} from "@/lib/db/sync";
import type { Profile } from "@/lib/types";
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

const SESSION_KEY = "piano.session";

const MUTATIONS = new Set([
  "completeLesson",
  "voidLesson",
  "applyHold",
  "releaseHold",
  "createPass",
  "addStudent",
  "addSchedule",
  "assignTeacher",
  "removeSchedule",
  "updateSchedule",
  "updateAcademySettings",
  "updateProfileName",
]);

function wrapStore(
  store: DemoStore,
  onMutate: (name: string, args: unknown[], result: unknown) => void,
): DemoStore {
  return new Proxy(store, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof prop !== "string" || typeof value !== "function") return value;
      if (!MUTATIONS.has(prop)) return value.bind(target);
      return (...args: unknown[]) => {
        const result = value.apply(target, args);
        if (result && typeof result === "object" && "ok" in result && result.ok === false) {
          return result;
        }
        onMutate(prop, args, result);
        return result;
      };
    },
  }) as DemoStore;
}

type AppContextValue = {
  store: DemoStore;
  user: Profile | null;
  ready: boolean;
  remote: boolean;
  remoteError: string | null;
  version: number;
  login: (loginId: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateMyName: (name: string) => { ok: true } | { ok: false; reason: string };
  bump: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const remote = isRemoteDb();
  const inner = useRef<DemoStore>(
    remote ? createEmptyStore(todayIso()) : createSeededStore(todayIso()),
  );
  const [user, setUser] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const clearRemoteSession = useCallback(() => {
    setUser(null);
    setRemoteError("unauthorized");
  }, []);

  const refresh = useCallback(async () => {
    if (!remote) return null;
    try {
      const err = await pullStore(inner.current);
      if (err) setRemoteError(err);
      else setRemoteError(null);
      bump();
      return err;
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        clearRemoteSession();
        return "unauthorized";
      }
      throw e;
    }
  }, [bump, clearRemoteSession, remote]);

  const store = useMemo(
    () =>
      wrapStore(inner.current, (name, args, result) => {
        bump();
        if (!remote) return;
        void persistMutation(name, args, result)
          .then(async (err) => {
            if (err) setRemoteError(err);
            await refresh();
          })
          .catch((e) => {
            if (e instanceof UnauthorizedError) clearRemoteSession();
            else setRemoteError(e instanceof Error ? e.message : "mutate failed");
          });
      }),
    [bump, clearRemoteSession, refresh, remote],
  );

  useEffect(() => {
    void (async () => {
      if (remote) {
        const me = await fetchMe();
        if (me) {
          await refresh();
          const profile = inner.current.profile(me.id) ?? me;
          setUser({ ...profile, loginId: me.loginId });
        }
      } else {
        const raw = window.sessionStorage.getItem(SESSION_KEY);
        if (raw) setUser(inner.current.profile(raw) ?? null);
      }
      setReady(true);
    })();
  }, [refresh, remote]);

  const login = useCallback(
    async (loginId: string, password: string) => {
      if (remote) {
        const { authPassword } = await import("@/lib/db/config");
        const mapped = authPassword(loginId, password);
        const boot = await bootstrapAuth(loginId, mapped);
        if (!boot.ok) {
          setRemoteError(boot.reason);
          return false;
        }
        await refresh();
        const seedErr = await seedIfEmpty();
        if (seedErr) {
          setRemoteError(seedErr);
          return false;
        }
        const refreshError = await refresh();
        const me = await fetchMe();
        if (!me) {
          setRemoteError(refreshError ?? "session missing after login");
          return false;
        }
        const profile = inner.current.profile(me.id);
        if (!profile) {
          setRemoteError(
            refreshError ?? "profile missing — bootstrap demo users first",
          );
          return false;
        }
        setUser({ ...profile, loginId });
        return true;
      }
      const profile = inner.current.login(loginId, password);
      if (!profile) return false;
      window.sessionStorage.setItem(SESSION_KEY, profile.id);
      setUser(profile);
      return true;
    },
    [refresh, remote],
  );

  const logout = useCallback(() => {
    window.sessionStorage.removeItem(SESSION_KEY);
    setUser(null);
    if (remote) void logoutRemote();
  }, [remote]);

  const updateMyName = useCallback(
    (name: string) => {
      if (!user) return { ok: false as const, reason: "not_found" };
      const result = store.updateProfileName(user.id, name);
      if (!result.ok) return result;
      setUser((current) =>
        current ? { ...current, name: result.profile.name } : current,
      );
      return { ok: true as const };
    },
    [store, user],
  );

  const value = useMemo(
    () => ({
      store,
      user,
      ready,
      remote,
      remoteError,
      version,
      login,
      logout,
      updateMyName,
      bump,
    }),
    [store, user, ready, remote, remoteError, version, login, logout, updateMyName, bump],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp outside provider");
  return ctx;
}
