import type { PullPayload } from "@/lib/db/pull";
import { DemoStore } from "@/lib/store/demo-store";
import type { Profile } from "@/lib/types";

export class UnauthorizedError extends Error {
  constructor() {
    super("unauthorized");
  }
}

async function readJson<T>(res: Response): Promise<T | null> {
  return (await res.json().catch(() => null)) as T | null;
}

function throwIfUnauthorized(res: Response): void {
  if (res.status === 401) throw new UnauthorizedError();
}

export async function pullStore(store: DemoStore): Promise<string | null> {
  const res = await fetch("/api/store/pull", { method: "POST" });
  throwIfUnauthorized(res);
  const body = await readJson<{
    ok?: boolean;
    reason?: string;
    data?: PullPayload;
  }>(res);
  if (!res.ok || !body?.ok || !body.data) {
    return body?.reason ?? `pull ${res.status}`;
  }
  store.ingest(body.data);
  return null;
}

export async function persistMutation(
  name: string,
  args: unknown[],
  result?: unknown,
): Promise<string | null> {
  const res = await fetch("/api/store/mutate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, args, result }),
  });
  throwIfUnauthorized(res);
  const body = await readJson<{ ok?: boolean; reason?: string }>(res);
  if (!res.ok || !body?.ok) return body?.reason ?? `mutate ${res.status}`;
  return null;
}

async function ensureDemoUsers(): Promise<string | null> {
  const res = await fetch("/api/bootstrap", { method: "POST" });
  const body = await readJson<{ ok?: boolean; reason?: string }>(res);
  if (!res.ok || !body?.ok) return body?.reason ?? `bootstrap ${res.status}`;
  return null;
}

export async function fetchMe(): Promise<Profile | null> {
  const res = await fetch("/api/auth/me");
  if (!res.ok) return null;
  const body = await readJson<{
    ok?: boolean;
    profile?: Profile;
  }>(res);
  return body?.ok && body.profile ? body.profile : null;
}

export async function logoutRemote(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
}

export async function loginRemote(
  loginId: string,
  password: string,
): Promise<{ ok: true; profile: Profile } | { ok: false; reason: string }> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ loginId, password }),
  });
  const body = await readJson<{
    ok?: boolean;
    reason?: string;
    profile?: Profile;
  }>(res);
  if (!res.ok || !body?.ok || !body.profile) {
    return { ok: false, reason: body?.reason ?? `login ${res.status}` };
  }
  return { ok: true, profile: body.profile };
}

export async function bootstrapAuth(
  loginId: string,
  password: string,
): Promise<{ ok: true; profile: Profile } | { ok: false; reason: string }> {
  const first = await loginRemote(loginId, password);
  if (first.ok) return first;
  const bootErr = await ensureDemoUsers();
  const second = await loginRemote(loginId, password);
  if (second.ok) return second;
  if (bootErr) {
    return { ok: false, reason: `${second.reason} — ${bootErr}` };
  }
  return second;
}

export async function seedIfEmpty(): Promise<string | null> {
  const res = await fetch("/api/store/seed", { method: "POST" });
  throwIfUnauthorized(res);
  const body = await readJson<{ ok?: boolean; reason?: string }>(res);
  if (!res.ok || !body?.ok) return body?.reason ?? `seed ${res.status}`;
  return null;
}
