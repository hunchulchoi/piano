# Supabase → Postgres Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove Supabase entirely and persist the piano academy app to local Postgres via `pg`, signed session cookies, and Next.js API routes while keeping `DemoStore` on the client.

**Architecture:** Browser keeps `DemoStore` and calls `/api/auth/*` + `/api/store/{pull,mutate}`. Server uses a `pg` pool on `DATABASE_URL`, bcrypt password hashes on `profiles`, and HMAC session cookie `piano_session`. One consolidated SQL migration under `db/migrations/` (no RLS, no `auth.users`).

**Tech Stack:** Next.js 16 (App Router), `pg`, `bcryptjs`, Node `crypto` HMAC, Vitest, Docker Compose Postgres 16.

**Spec:** `docs/superpowers/specs/2026-09-08-supabase-to-postgres-design.md`

## Global Constraints

- Full Supabase removal (not hybrid); no `@supabase/supabase-js` at end.
- Auth = httpOnly cookie `piano_session` + `profiles.password_hash` (bcrypt).
- Keep client `DemoStore`; remote path uses fetch APIs only.
- DB access = `pg` + SQL only (no ORM).
- Fresh DB only; no remote dump.
- Client flag: `NEXT_PUBLIC_USE_DB=1`. Server: `DATABASE_URL`, `SESSION_SECRET`.
- Demo mode without `NEXT_PUBLIC_USE_DB` still uses in-memory store + `sessionStorage`.
- Commit after each task; do not amend pushed commits; do not update git config.

## File map

| Path | Responsibility |
|---|---|
| `db/migrations/20260908100000_init.sql` | Consolidated schema + RPCs with `p_actor_id` |
| `scripts/db-migrate.sh` | Apply migration via `psql` |
| `apps/web/lib/db/pool.ts` | Server-only `pg` Pool |
| `apps/web/lib/db/session.ts` | Sign/verify session cookie payload |
| `apps/web/lib/db/password.ts` | bcrypt hash/verify |
| `apps/web/lib/db/access.ts` | Director/teacher row filters + `requireSession` |
| `apps/web/lib/db/demo-users.ts` | Demo login specs (moved) |
| `apps/web/lib/db/config.ts` | `isRemoteDb()` from `NEXT_PUBLIC_USE_DB` |
| `apps/web/lib/db/sync.ts` | Client fetch pull/mutate/bootstrap/seed |
| `apps/web/lib/db/persist.ts` | Server-side mutate dispatch (SQL/RPC) |
| `apps/web/lib/db/pull.ts` | Server-side pull + mapping |
| `apps/web/app/api/auth/login/route.ts` | Login |
| `apps/web/app/api/auth/logout/route.ts` | Logout |
| `apps/web/app/api/auth/me/route.ts` | Current profile |
| `apps/web/app/api/store/pull/route.ts` | Pull store |
| `apps/web/app/api/store/mutate/route.ts` | Persist mutation |
| `apps/web/app/api/bootstrap/route.ts` | Upsert demo profiles |
| `apps/web/lib/app-context.tsx` | Wire remote path to new APIs |
| `compose.yaml` | Add postgres service; drop Supabase env |
| `.env.example` | Postgres + session vars |

---

### Task 1: Session + password helpers (TDD)

**Files:**
- Create: `apps/web/lib/db/session.ts`
- Create: `apps/web/lib/db/password.ts`
- Create: `apps/web/lib/db/session.test.ts`
- Create: `apps/web/lib/db/password.test.ts`
- Modify: `apps/web/package.json` (add `bcryptjs`, `@types/bcryptjs`)

**Interfaces:**
- Consumes: Node `crypto`, `bcryptjs`
- Produces:
  - `signSession(userId: string, secret: string, nowMs?: number): string`
  - `verifySession(token: string, secret: string, nowMs?: number): { userId: string } | null`
  - `COOKIE_NAME = "piano_session"`
  - `hashPassword(plain: string): Promise<string>`
  - `verifyPassword(plain: string, hash: string): Promise<boolean>`

- [ ] **Step 1: Install deps**

```bash
cd apps/web && npm install bcryptjs && npm install -D @types/bcryptjs
```

- [ ] **Step 2: Write failing session tests**

```ts
// apps/web/lib/db/session.test.ts
import { describe, expect, it } from "vitest";
import { signSession, verifySession } from "./session";

const SECRET = "test-secret-at-least-16";

describe("session", () => {
  it("round-trips userId", () => {
    const token = signSession("user-1", SECRET, 1_000_000);
    expect(verifySession(token, SECRET, 1_000_000)).toEqual({ userId: "user-1" });
  });

  it("rejects tampered token", () => {
    const token = signSession("user-1", SECRET, 1_000_000);
    expect(verifySession(token + "x", SECRET, 1_000_000)).toBeNull();
  });

  it("rejects expired token", () => {
    const token = signSession("user-1", SECRET, 1_000_000);
    expect(verifySession(token, SECRET, 1_000_000 + 8 * 24 * 60 * 60 * 1000)).toBeNull();
  });
});
```

- [ ] **Step 3: Run session tests — expect FAIL**

```bash
cd apps/web && npm test -- lib/db/session.test.ts
```

Expected: FAIL (module not found)

- [ ] **Step 4: Implement session**

```ts
// apps/web/lib/db/session.ts
import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "piano_session";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function b64url(buf: Buffer | string): string {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromB64url(s: string): Buffer {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  return Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
}

export function signSession(
  userId: string,
  secret: string,
  nowMs = Date.now(),
): string {
  const exp = nowMs + MAX_AGE_MS;
  const payload = b64url(`${userId}.${exp}`);
  const sig = b64url(createHmac("sha256", secret).update(payload).digest());
  return `${payload}.${sig}`;
}

export function verifySession(
  token: string,
  secret: string,
  nowMs = Date.now(),
): { userId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = b64url(createHmac("sha256", secret).update(payload).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const raw = fromB64url(payload).toString("utf8");
  const dot = raw.lastIndexOf(".");
  if (dot < 0) return null;
  const userId = raw.slice(0, dot);
  const exp = Number(raw.slice(dot + 1));
  if (!userId || !Number.isFinite(exp) || nowMs > exp) return null;
  return { userId };
}
```

- [ ] **Step 5: Write failing password tests + implement**

```ts
// apps/web/lib/db/password.test.ts
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password", () => {
  it("verifies matching password", async () => {
    const hash = await hashPassword("director");
    expect(await verifyPassword("director", hash)).toBe(true);
    expect(await verifyPassword("nope", hash)).toBe(false);
  });
});
```

```ts
// apps/web/lib/db/password.ts
import bcrypt from "bcryptjs";

const ROUNDS = 10;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS);
}

export async function verifyPassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
```

- [ ] **Step 6: Run tests — expect PASS**

```bash
cd apps/web && npm test -- lib/db/session.test.ts lib/db/password.test.ts
```

- [ ] **Step 7: Commit**

```bash
git add apps/web/package.json apps/web/package-lock.json \
  apps/web/lib/db/session.ts apps/web/lib/db/session.test.ts \
  apps/web/lib/db/password.ts apps/web/lib/db/password.test.ts
git commit -m "feat: add session cookie and password helpers"
```

---

### Task 2: Consolidated Postgres migration

**Files:**
- Create: `db/migrations/20260908100000_init.sql`
- Create: `scripts/db-migrate.sh`
- Modify: `package.json` (root) — add `"db:migrate": "bash scripts/db-migrate.sh"`

**Interfaces:**
- Consumes: none
- Produces: schema with `profiles(login_id, password_hash)`, domain tables, RPCs taking `p_actor_id`

- [ ] **Step 1: Write migration SQL**

Create `db/migrations/20260908100000_init.sql` with full content below (single file, idempotent-ish for fresh DB — assume empty database).

```sql
-- Piano academy schema for direct Postgres (no Supabase auth/RLS).

create extension if not exists "pgcrypto";

create type public.user_role as enum ('director', 'teacher');
create type public.pass_status as enum ('active', 'held', 'expired', 'cancelled');
create type public.lesson_kind as enum ('regular', 'makeup');
create type public.lesson_status as enum ('done', 'void');
create type public.student_status as enum ('active', 'archived');

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  login_id text not null unique,
  password_hash text not null,
  role public.user_role not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  guardian_phone text not null default '',
  photo_url text not null default '',
  memo text not null default '',
  teacher_id uuid not null references public.profiles (id),
  status public.student_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.passes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id),
  months int not null check (months in (1, 2, 3, 6, 12)),
  total_lessons int not null check (total_lessons > 0),
  paid_on date not null,
  start_on date not null,
  end_on date not null,
  paid_amount int not null default 0,
  pay_method text not null default 'card' check (pay_method in ('card', 'cash')),
  memo text not null default '',
  status public.pass_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  pass_id uuid not null references public.passes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id),
  taught_at timestamptz not null default now(),
  kind public.lesson_kind not null default 'regular',
  status public.lesson_status not null default 'done',
  content text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

create table public.holds (
  id uuid primary key default gen_random_uuid(),
  pass_id uuid not null references public.passes (id) on delete cascade,
  days int not null check (days >= 1),
  start_on date not null,
  end_on date not null,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id),
  weekday int not null check (weekday between 0 and 6),
  start_time time not null,
  room text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.academy_settings (
  id int primary key default 1 check (id = 1),
  rooms text[] not null default array['홀', '레슨실1', '레슨실2'],
  fees jsonb not null default '{"1":120000,"2":240000,"3":360000,"6":720000,"12":1440000}'::jsonb,
  open_weekdays int[] not null default array[1, 2, 3, 4, 5, 6],
  updated_at timestamptz not null default now()
);

insert into public.academy_settings (id) values (1) on conflict (id) do nothing;

create table public.student_teacher_history (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create index students_teacher_id_idx on public.students (teacher_id);
create index passes_student_id_idx on public.passes (student_id);
create index lessons_pass_id_idx on public.lessons (pass_id);
create index schedules_student_id_idx on public.schedules (student_id);
create index schedules_teacher_id_idx on public.schedules (teacher_id);

create or replace function public.is_director(p_actor_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_actor_id and p.role = 'director'
  );
$$;

create or replace function public.remaining_lessons(p_pass_id uuid)
returns int
language sql
stable
as $$
  select greatest(
    0,
    (select total_lessons from public.passes where id = p_pass_id)
    - (select count(*)::int from public.lessons
       where pass_id = p_pass_id and status = 'done')
  );
$$;

create or replace function public.can_access_student(p_actor_id uuid, p_student_id uuid)
returns boolean
language sql
stable
as $$
  select public.is_director(p_actor_id)
    or exists (
      select 1 from public.students st
      where st.id = p_student_id and st.teacher_id = p_actor_id
    )
    or exists (
      select 1 from public.schedules sc
      where sc.student_id = p_student_id and sc.teacher_id = p_actor_id and sc.active
    );
$$;

create or replace function public.complete_lesson(
  p_actor_id uuid,
  p_pass_id uuid,
  p_content text default '',
  p_note text default '',
  p_teacher_id uuid default null
)
returns public.lessons
language plpgsql
as $$
declare
  v_pass public.passes;
  v_student public.students;
  v_teacher_id uuid;
  v_remaining int;
  v_lesson public.lessons;
begin
  select * into v_pass from public.passes where id = p_pass_id;
  if not found then raise exception 'no_pass'; end if;
  select * into v_student from public.students where id = v_pass.student_id;

  if public.is_director(p_actor_id) then
    v_teacher_id := coalesce(p_teacher_id, v_student.teacher_id);
  else
    v_teacher_id := p_actor_id;
    if not public.can_access_student(p_actor_id, v_student.id) then
      raise exception 'forbidden';
    end if;
  end if;

  if not exists (
    select 1 from public.profiles p where p.id = v_teacher_id and p.role = 'teacher'
  ) then raise exception 'no_teacher'; end if;
  if v_pass.status = 'held' then raise exception 'held'; end if;
  if v_pass.status = 'cancelled' then raise exception 'cancelled'; end if;
  if current_date > v_pass.end_on then raise exception 'expired'; end if;
  v_remaining := public.remaining_lessons(p_pass_id);
  if v_remaining <= 0 then raise exception 'no_remaining'; end if;

  insert into public.lessons (
    pass_id, student_id, teacher_id, kind, status, content, note
  ) values (
    v_pass.id, v_student.id, v_teacher_id, 'regular', 'done',
    coalesce(p_content, ''), coalesce(p_note, '')
  ) returning * into v_lesson;
  return v_lesson;
end;
$$;

create or replace function public.void_lesson(p_actor_id uuid, p_lesson_id uuid)
returns void
language plpgsql
as $$
declare
  v_lesson public.lessons;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id;
  if not found then raise exception 'no_lesson'; end if;
  if not public.can_access_student(p_actor_id, v_lesson.student_id) then
    raise exception 'forbidden';
  end if;
  if v_lesson.status = 'void' then raise exception 'already_void'; end if;
  update public.lessons set status = 'void' where id = p_lesson_id;
end;
$$;

create or replace function public.apply_hold(
  p_actor_id uuid, p_pass_id uuid, p_days int
)
returns public.passes
language plpgsql
as $$
declare
  v_pass public.passes;
  v_student public.students;
begin
  if p_days < 1 then raise exception 'bad_days'; end if;
  select * into v_pass from public.passes where id = p_pass_id;
  if not found then raise exception 'no_pass'; end if;
  select * into v_student from public.students where id = v_pass.student_id;
  if not public.can_access_student(p_actor_id, v_student.id) then
    raise exception 'forbidden';
  end if;
  if v_pass.status = 'cancelled' then raise exception 'cancelled'; end if;

  update public.passes
    set end_on = end_on + p_days, status = 'held', updated_at = now()
    where id = p_pass_id
    returning * into v_pass;

  insert into public.holds (pass_id, days, start_on, end_on, created_by)
  values (p_pass_id, p_days, current_date, current_date + p_days, p_actor_id);

  return v_pass;
end;
$$;

create or replace function public.release_hold(p_actor_id uuid, p_pass_id uuid)
returns public.passes
language plpgsql
as $$
declare
  v_pass public.passes;
  v_student public.students;
begin
  select * into v_pass from public.passes where id = p_pass_id;
  if not found then raise exception 'no_pass'; end if;
  select * into v_student from public.students where id = v_pass.student_id;
  if not public.can_access_student(p_actor_id, v_student.id) then
    raise exception 'forbidden';
  end if;
  if v_pass.status <> 'held' then raise exception 'not_held'; end if;
  update public.passes
    set status = 'active', updated_at = now()
    where id = p_pass_id
    returning * into v_pass;
  return v_pass;
end;
$$;

create or replace function public.create_pass(
  p_actor_id uuid,
  p_student_id uuid,
  p_months int,
  p_paid_on date,
  p_paid_amount int,
  p_memo text default '',
  p_pay_method text default 'card',
  p_start_on date default null,
  p_total_lessons int default null
)
returns public.passes
language plpgsql
as $$
declare
  v_student public.students;
  v_pass public.passes;
  v_start date;
  v_total int;
begin
  select * into v_student from public.students where id = p_student_id;
  if not found then raise exception 'no_student'; end if;
  if not public.can_access_student(p_actor_id, v_student.id) then
    raise exception 'forbidden';
  end if;
  if p_months not in (1, 2, 3, 6, 12) then raise exception 'bad_months'; end if;
  v_start := coalesce(p_start_on, p_paid_on);
  v_total := coalesce(p_total_lessons, p_months * 4);
  insert into public.passes (
    student_id, teacher_id, months, total_lessons, paid_on, start_on, end_on,
    paid_amount, pay_method, memo, status
  ) values (
    v_student.id, v_student.teacher_id, p_months, v_total, p_paid_on, v_start,
    (v_start + (p_months || ' months')::interval)::date,
    p_paid_amount, coalesce(p_pay_method, 'card'), coalesce(p_memo, ''), 'active'
  ) returning * into v_pass;
  return v_pass;
end;
$$;
```

- [ ] **Step 2: Write migrate script**

```bash
#!/usr/bin/env bash
# scripts/db-migrate.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi
: "${DATABASE_URL:?DATABASE_URL required}"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$ROOT/db/migrations/20260908100000_init.sql"
echo "migrate ok"
```

```bash
chmod +x scripts/db-migrate.sh
```

Root `package.json` scripts add:

```json
"db:migrate": "bash scripts/db-migrate.sh"
```

- [ ] **Step 3: Apply against local Postgres (must be running)**

```bash
npm run db:migrate
```

Expected: `migrate ok` (or create DB `pianist` first if missing: `createdb pianist`)

- [ ] **Step 4: Commit**

```bash
git add db/migrations/20260908100000_init.sql scripts/db-migrate.sh package.json
git commit -m "feat: add Postgres init migration without Supabase auth"
```

---

### Task 3: pg pool + config + demo-users + access

**Files:**
- Create: `apps/web/lib/db/pool.ts`
- Create: `apps/web/lib/db/config.ts`
- Create: `apps/web/lib/db/demo-users.ts`
- Create: `apps/web/lib/db/access.ts`
- Create: `apps/web/lib/db/access.test.ts`
- Modify: `apps/web/package.json` — add `pg`, `@types/pg`

**Interfaces:**
- Produces:
  - `getPool(): Pool`
  - `isRemoteDb(): boolean`
  - `sessionSecret(): string`
  - `DEMO_USERS` (same shape as today)
  - `requireSession(req: Request): Promise<{ userId: string; role: "director"|"teacher"; name: string; loginId: string }>`
  - `studentFilterSql(alias: string, actor: {userId, role}): { sql: string; params: unknown[] }`

- [ ] **Step 1: Install pg**

```bash
cd apps/web && npm install pg && npm install -D @types/pg
```

- [ ] **Step 2: Write access test (teacher filter)**

```ts
// apps/web/lib/db/access.test.ts
import { describe, expect, it } from "vitest";
import { studentWhereClause } from "./access";

describe("studentWhereClause", () => {
  it("director sees all", () => {
    const q = studentWhereClause("s", {
      userId: "d1",
      role: "director",
    });
    expect(q.sql).toBe("TRUE");
    expect(q.params).toEqual([]);
  });

  it("teacher filters by teacher_id or active schedule", () => {
    const q = studentWhereClause("s", {
      userId: "t1",
      role: "teacher",
    });
    expect(q.sql).toContain("s.teacher_id = $1");
    expect(q.params).toEqual(["t1"]);
  });
});
```

- [ ] **Step 3: Implement modules**

```ts
// apps/web/lib/db/config.ts
export function isRemoteDb(): boolean {
  return process.env.NEXT_PUBLIC_USE_DB === "1";
}

export function sessionSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET missing");
  return s;
}

export function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL missing");
  return url;
}
```

```ts
// apps/web/lib/db/pool.ts
import { Pool } from "pg";
import { databaseUrl } from "./config";

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) pool = new Pool({ connectionString: databaseUrl() });
  return pool;
}
```

```ts
// apps/web/lib/db/demo-users.ts
export type DemoUserSpec = {
  password: string;
  name: string;
  role: "director" | "teacher";
};

export const DEMO_USERS: Record<string, DemoUserSpec> = {
  yuna: { password: "yuna1234", name: "유나", role: "teacher" },
  minsu: { password: "minsu1234", name: "민수", role: "teacher" },
  director: { password: "director", name: "원장", role: "director" },
};
```

```ts
// apps/web/lib/db/access.ts
import { cookies } from "next/headers";
import { getPool } from "./pool";
import { COOKIE_NAME, verifySession } from "./session";
import { sessionSecret } from "./config";

export type SessionUser = {
  userId: string;
  role: "director" | "teacher";
  name: string;
  loginId: string;
};

export function studentWhereClause(
  alias: string,
  actor: { userId: string; role: "director" | "teacher" },
): { sql: string; params: unknown[] } {
  if (actor.role === "director") return { sql: "TRUE", params: [] };
  return {
    sql: `(${alias}.teacher_id = $1 OR EXISTS (
      SELECT 1 FROM schedules sc
      WHERE sc.student_id = ${alias}.id AND sc.teacher_id = $1 AND sc.active
    ))`,
    params: [actor.userId],
  };
}

export async function requireSession(): Promise<SessionUser> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) throw new AuthError("unauthorized");
  const parsed = verifySession(token, sessionSecret());
  if (!parsed) throw new AuthError("unauthorized");
  const { rows } = await getPool().query<{
    id: string;
    role: "director" | "teacher";
    name: string;
    login_id: string;
  }>("select id, role, name, login_id from profiles where id = $1", [
    parsed.userId,
  ]);
  const row = rows[0];
  if (!row) throw new AuthError("unauthorized");
  return {
    userId: row.id,
    role: row.role,
    name: row.name,
    loginId: row.login_id,
  };
}

export class AuthError extends Error {
  status = 401;
  constructor(message: string) {
    super(message);
  }
}
```

- [ ] **Step 4: Run access test**

```bash
cd apps/web && npm test -- lib/db/access.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/web/package.json apps/web/package-lock.json \
  apps/web/lib/db/pool.ts apps/web/lib/db/config.ts \
  apps/web/lib/db/demo-users.ts apps/web/lib/db/access.ts \
  apps/web/lib/db/access.test.ts
git commit -m "feat: add pg pool, db config, and access helpers"
```

---

### Task 4: Auth API routes

**Files:**
- Create: `apps/web/app/api/auth/login/route.ts`
- Create: `apps/web/app/api/auth/logout/route.ts`
- Create: `apps/web/app/api/auth/me/route.ts`

**Interfaces:**
- Consumes: `getPool`, `verifyPassword`, `signSession`, `COOKIE_NAME`, `requireSession`
- Produces: HTTP cookie session; JSON `{ ok, profile? }`

- [ ] **Step 1: Implement login**

```ts
// apps/web/app/api/auth/login/route.ts
import { NextResponse } from "next/server";
import { getPool } from "@/lib/db/pool";
import { verifyPassword } from "@/lib/db/password";
import { COOKIE_NAME, signSession } from "@/lib/db/session";
import { sessionSecret } from "@/lib/db/config";

export async function POST(req: Request) {
  const body = (await req.json()) as { loginId?: string; password?: string };
  const loginId = body.loginId?.trim() ?? "";
  const password = body.password ?? "";
  if (!loginId || !password) {
    return NextResponse.json({ ok: false, reason: "missing credentials" }, { status: 400 });
  }
  const { rows } = await getPool().query<{
    id: string;
    password_hash: string;
    role: "director" | "teacher";
    name: string;
    login_id: string;
  }>("select id, password_hash, role, name, login_id from profiles where login_id = $1", [
    loginId,
  ]);
  const row = rows[0];
  if (!row || !(await verifyPassword(password, row.password_hash))) {
    return NextResponse.json({ ok: false, reason: "invalid credentials" }, { status: 401 });
  }
  const token = signSession(row.id, sessionSecret());
  const res = NextResponse.json({
    ok: true,
    profile: {
      id: row.id,
      role: row.role,
      name: row.name,
      loginId: row.login_id,
    },
  });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
```

- [ ] **Step 2: Implement logout + me**

```ts
// apps/web/app/api/auth/logout/route.ts
import { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/db/session";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
```

```ts
// apps/web/app/api/auth/me/route.ts
import { NextResponse } from "next/server";
import { AuthError, requireSession } from "@/lib/db/access";

export async function GET() {
  try {
    const user = await requireSession();
    return NextResponse.json({
      ok: true,
      profile: {
        id: user.userId,
        role: user.role,
        name: user.name,
        loginId: user.loginId,
      },
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ ok: false, reason: e.message }, { status: 401 });
    }
    throw e;
  }
}
```

- [ ] **Step 3: Manual smoke after bootstrap exists (or skip until Task 5)**

If profiles empty, login returns 401 — OK until bootstrap.

- [ ] **Step 4: Commit**

```bash
git add apps/web/app/api/auth
git commit -m "feat: add cookie session auth API routes"
```

---

### Task 5: Bootstrap + pull + mutate server

**Files:**
- Create: `apps/web/lib/db/pull.ts`
- Create: `apps/web/lib/db/persist.ts`
- Create: `apps/web/app/api/store/pull/route.ts`
- Create: `apps/web/app/api/store/mutate/route.ts`
- Modify: `apps/web/app/api/bootstrap/route.ts`

**Interfaces:**
- Produces:
  - `pullStoreData(actor: SessionUser): Promise<IngestPayload>`
  - `persistMutation(actor, name, args, result): Promise<string | null>`
  - Bootstrap upserts `DEMO_USERS` with bcrypt hashes

- [ ] **Step 1: Rewrite bootstrap**

Replace `apps/web/app/api/bootstrap/route.ts` entirely:

```ts
import { NextResponse } from "next/server";
import { DEMO_USERS } from "@/lib/db/demo-users";
import { hashPassword } from "@/lib/db/password";
import { getPool } from "@/lib/db/pool";

export async function POST() {
  try {
    const pool = getPool();
    for (const [loginId, spec] of Object.entries(DEMO_USERS)) {
      const passwordHash = await hashPassword(spec.password);
      await pool.query(
        `insert into profiles (login_id, password_hash, role, name)
         values ($1, $2, $3, $4)
         on conflict (login_id) do update set
           password_hash = excluded.password_hash,
           role = excluded.role,
           name = excluded.name,
           updated_at = now()`,
        [loginId, passwordHash, spec.role, spec.name],
      );
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    const reason = e instanceof Error ? e.message : "bootstrap failed";
    return NextResponse.json({ ok: false, reason }, { status: 500 });
  }
}
```

- [ ] **Step 2: Implement pull.ts**

Map snake_case rows to the same client ingest shape used today in `lib/supabase/sync.ts` `pullStore` (profiles, students, passes, lessons, holds, schedules, settings). Filter students (and dependent tables via student ids) with `studentWhereClause` for teachers; directors get all.

Key query pattern:

```ts
const where = studentWhereClause("s", actor);
const students = await pool.query(
  `select s.* from students s where ${where.sql}`,
  where.params,
);
```

For profiles: directors see all; teachers see self + directors + teachers who share visible students (simplest OK: all profiles — matches current remote select of all profiles).

Return plain JSON object; route wraps it.

- [ ] **Step 3: Implement persist.ts**

Port every branch from `persistMutation` in `lib/supabase/sync.ts`:

| name | SQL |
|---|---|
| `completeLesson` | `select * from complete_lesson($actor, $pass, $content, $note, $teacher)` |
| `voidLesson` | `select void_lesson($actor, $id)` |
| `applyHold` | `select * from apply_hold($actor, $pass, $days)` |
| `releaseHold` | `select * from release_hold($actor, $pass)` |
| `createPass` | insert into `passes` using `result.pass` fields (keep client ids) |
| `addStudent` | insert `students` |
| `addSchedule` | insert `schedules` |
| `assignTeacher` | update `students.teacher_id` |
| `removeSchedule` | delete schedule |
| `updateSchedule` | update schedule fields |
| `updateProfileName` | update `profiles.name` (only self or director) |
| `updateAcademySettings` | upsert `academy_settings` id=1 (director only) |

For seed path that previously called `create_pass` RPC: either insert passes directly (as createPass mutate does) or call `create_pass` RPC with actor.

Return `null` on success, error message string on failure.

- [ ] **Step 4: Wire routes**

```ts
// pull/route.ts — requireSession, pullStoreData, JSON
// mutate/route.ts — body { name, args, result }, requireSession, persistMutation
```

- [ ] **Step 5: Smoke**

```bash
# ensure .env has DATABASE_URL SESSION_SECRET NEXT_PUBLIC_USE_DB=1
curl -X POST http://localhost:3000/api/bootstrap
curl -c /tmp/piano.ck -X POST http://localhost:3000/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"loginId":"director","password":"director"}'
curl -b /tmp/piano.ck http://localhost:3000/api/auth/me
curl -b /tmp/piano.ck -X POST http://localhost:3000/api/store/pull
```

Expected: bootstrap ok, login ok, me returns director, pull returns empty collections.

- [ ] **Step 6: Commit**

```bash
git add apps/web/lib/db/pull.ts apps/web/lib/db/persist.ts \
  apps/web/app/api/store apps/web/app/api/bootstrap/route.ts
git commit -m "feat: add Postgres pull, mutate, and bootstrap APIs"
```

---

### Task 6: Client sync + app-context

**Files:**
- Create: `apps/web/lib/db/sync.ts`
- Modify: `apps/web/lib/app-context.tsx`
- Delete after cutover: `apps/web/lib/supabase/*` (Task 7)

**Interfaces:**
- Produces client functions:
  - `pullStore(store): Promise<string | null>`
  - `persistMutation(name, args, result): Promise<string | null>`
  - `bootstrapAuth(loginId, password): Promise<{ok:true}|{ok:false,reason}>`
  - `seedIfEmpty(store): Promise<string | null>`
  - `fetchMe(): Promise<Profile | null>`
  - `logoutRemote(): Promise<void>`

- [ ] **Step 1: Implement client sync**

`pullStore`: `POST /api/store/pull` → `store.ingest(body)`.

`persistMutation`: `POST /api/store/mutate` with JSON body.

`bootstrapAuth`: `POST /api/bootstrap` then `POST /api/auth/login` with `{loginId, password}` (apply existing `authPassword` mapping for yuna→yuna1234 if still desired — move `authPassword` into `lib/db/config.ts`).

`seedIfEmpty`: count via pull (students length) or dedicated check; if empty, create roster using store methods so Proxy persist fires (preferred) OR call mutate APIs directly mirroring old seed inserts. Prefer: after login as director, call store `addStudent` / `createPass` / `addSchedule` so one persist path.

`fetchMe`: `GET /api/auth/me`.

- [ ] **Step 2: Rewrite app-context remote path**

- `remote = isRemoteDb()` from `@/lib/db/config`
- Remove all `getSupabase()` / `client.auth.*`
- On mount: if remote, `fetchMe()` → if profile, `pullStore` → setUser
- `login`: `bootstrapAuth` → `pullStore` → `seedIfEmpty` → `pullStore` → setUser
- `logout`: clear local state + `POST /api/auth/logout`
- Mutate proxy: call `persistMutation(name, args, result)` then `refresh`

Keep non-remote demo path unchanged (`sessionStorage` + seeded store).

- [ ] **Step 3: Run unit tests**

```bash
cd apps/web && npm test
```

Expected: existing demo-store tests PASS; new db tests PASS.

- [ ] **Step 4: Commit**

```bash
git add apps/web/lib/db/sync.ts apps/web/lib/db/config.ts apps/web/lib/app-context.tsx
git commit -m "feat: wire DemoStore remote path to Postgres APIs"
```

---

### Task 7: Compose, env, remove Supabase, docs

**Files:**
- Modify: `compose.yaml`, `apps/web/Dockerfile`, `.env.example`, `README.md`, `docs/architecture.md`
- Delete: `apps/web/lib/supabase/`, `supabase/` (after confirming `db/migrations` works)
- Modify: `apps/web/package.json` — remove `@supabase/supabase-js`

- [ ] **Step 1: Update compose**

```yaml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-postgres}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB:-pianist}
    ports:
      - "${POSTGRES_PORT:-5432}:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $$POSTGRES_USER -d $$POSTGRES_DB"]
      interval: 5s
      timeout: 5s
      retries: 10

  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile
      args:
        NEXT_PUBLIC_USE_DB: ${NEXT_PUBLIC_USE_DB:-1}
    environment:
      NEXT_PUBLIC_USE_DB: ${NEXT_PUBLIC_USE_DB:-1}
      DATABASE_URL: ${DATABASE_URL}
      SESSION_SECRET: ${SESSION_SECRET}
    ports:
      - "${PORT:-3000}:3000"
    depends_on:
      db:
        condition: service_healthy
    restart: unless-stopped

volumes:
  pgdata:
```

- [ ] **Step 2: Dockerfile build arg**

Replace Supabase ARGs with:

```dockerfile
ARG NEXT_PUBLIC_USE_DB=1
ENV NEXT_PUBLIC_USE_DB=$NEXT_PUBLIC_USE_DB
```

- [ ] **Step 3: .env.example**

```env
NEXT_PUBLIC_DEMO=0
NEXT_PUBLIC_USE_DB=1
SESSION_SECRET=change-me-long-random
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=
POSTGRES_DB=pianist
DATABASE_URL=postgresql://postgres:PASSWORD@localhost:5432/pianist
```

Ensure real `.env` has `SESSION_SECRET` and `NEXT_PUBLIC_USE_DB=1`; remove Supabase keys from active use (can leave commented).

- [ ] **Step 4: Uninstall supabase + delete old dirs**

```bash
cd apps/web && npm uninstall @supabase/supabase-js
rm -rf apps/web/lib/supabase supabase
```

Update all imports; grep for `supabase` must be empty (except docs/archive).

- [ ] **Step 5: Docs**

Update `README.md` and `docs/architecture.md`: stack = Postgres + cookie session; migrate via `npm run db:migrate`; bootstrap via `/api/bootstrap`.

- [ ] **Step 6: Final verification**

```bash
npm run db:migrate
cd apps/web && npm test
# start dev, login director / director, +1 lesson, refresh
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: remove Supabase; run app on Postgres session APIs"
```

---

## Spec coverage checklist

| Spec item | Task |
|---|---|
| Full Supabase removal | 7 |
| Session cookie + password_hash | 1, 2, 4, 5 |
| DemoStore + API pull/mutate | 5, 6 |
| `pg` + SQL migration | 2, 3 |
| Fresh DB + bootstrap + seed | 5, 6 |
| `NEXT_PUBLIC_USE_DB` / env cleanup | 3, 7 |
| Compose postgres | 7 |
| RPC `p_actor_id` | 2, 5 |
| Unit tests session/password/access | 1, 3 |
| Demo mode without flag | 6 |

## Self-review notes

- No ORM; no remote dump; Auth stays self-hosted (user confirmed A).
- `lib/db-client` naming rejected in favor of `lib/db` (matches spec fix).
- Seed uses store mutations after director login so persist path stays single.
