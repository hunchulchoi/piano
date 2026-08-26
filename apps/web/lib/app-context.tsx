"use client";

import { createEmptyStore, createSeededStore, DemoStore, todayIso } from "@/lib/store/demo-store";
import {
  authPassword,
  getSupabase,
  isRemoteDb,
} from "@/lib/supabase/client";
import {
  bootstrapAuth,
  persistMutation,
  pullStore,
  seedIfEmpty,
} from "@/lib/supabase/sync";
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

  const refresh = useCallback(async () => {
    const client = getSupabase();
    if (!client) return;
    const err = await pullStore(inner.current, client);
    if (err) setRemoteError(err);
    else setRemoteError(null);
    bump();
  }, [bump]);

  const store = useMemo(
    () =>
      wrapStore(inner.current, (name, args, result) => {
        bump();
        const client = getSupabase();
        if (!client || !remote) return;
        void persistMutation(client, name, args, result).then(async (err) => {
          if (err) setRemoteError(err);
          await refresh();
        });
      }),
    [bump, refresh, remote],
  );

  useEffect(() => {
    void (async () => {
      if (remote) {
        const client = getSupabase();
        if (client) {
          const { data } = await client.auth.getSession();
          if (data.session) {
            await refresh();
            const uid = data.session.user.id;
            const profile = inner.current.profile(uid);
            if (profile) {
              setUser({
                ...profile,
                loginId: data.session.user.email ?? profile.loginId,
              });
            }
          }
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
        const client = getSupabase();
        if (!client) return false;
        const mapped = authPassword(loginId, password);
        const boot = await bootstrapAuth(client, loginId, mapped);
        if (!boot.ok) {
          setRemoteError(boot.reason);
          return false;
        }
        await refresh();
        const seedErr = await seedIfEmpty(inner.current, client, {
          loginId,
          password: mapped,
        });
        if (seedErr) setRemoteError(seedErr);
        await refresh();
        const { data } = await client.auth.getUser();
        const uid = data.user?.id;
        if (!uid) return false;
        const profile = inner.current.profile(uid);
        if (!profile) {
          setRemoteError("profile missing — SQL 마이그레이션을 실행하세요");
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
    if (remote) void getSupabase()?.auth.signOut();
  }, [remote]);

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
      bump,
    }),
    [store, user, ready, remote, remoteError, version, login, logout, bump],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp outside provider");
  return ctx;
}
