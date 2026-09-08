# Design: Replace Supabase with direct Postgres

Date: 2026-09-08  
Status: approved (chat) — pending user review of this file

## Goal

Remove Supabase Auth, PostgREST client, and RLS. Persist the existing piano academy app against a local/self-hosted Postgres via `DATABASE_URL`, using Next.js API routes and signed session cookies.

## Decisions (locked)

| Topic | Choice |
|---|---|
| Scope | Full Supabase removal (not hybrid) |
| Auth | Server session cookie + `password_hash` on `profiles` |
| Client data | Keep `DemoStore`; replace pull/persist with Next API |
| DB access | `pg` (node-postgres) + SQL migrations (no ORM) |
| Existing remote data | Discard; fresh DB + bootstrap + seed |

## Architecture

```
Browser
  DemoStore (unchanged command/query surface)
  lib/db (fetch wrappers; replaces @supabase/supabase-js)
       │
       ▼
Next.js API (cookie session)
  /api/auth/{login,logout,me}
  /api/store/{pull,mutate}
  /api/bootstrap
       │
       ▼
pg pool → Postgres (DATABASE_URL)
```

- Client flag: `NEXT_PUBLIC_USE_DB=1` (replaces `isRemoteDb()` based on Supabase URL/key).
- Server-only: `DATABASE_URL`, `SESSION_SECRET`, `POSTGRES_*`.
- Docker Compose: add `postgres:16` with volume; `web` depends on it and receives `DATABASE_URL`.

## Auth

### Schema

- Drop `profiles.id` FK to `auth.users`.
- Add `profiles.login_id text unique not null`.
- Add `profiles.password_hash text not null`.
- Demo users (`director`, `yuna`, `minsu`) inserted/upserted by bootstrap with bcrypt hashes.

### Session

- On successful login, set httpOnly cookie `piano_session` (HMAC-signed payload: `userId`, expiry).
- Endpoints:
  - `POST /api/auth/login` — `{ loginId, password }` → set cookie
  - `POST /api/auth/logout` — clear cookie
  - `GET /api/auth/me` — current profile or 401
- Remote path in `app-context` uses these APIs only. Local demo mode (no `NEXT_PUBLIC_USE_DB`) keeps in-memory store + `sessionStorage`.

### Authorization

- Drop all RLS policies and `auth.uid()`-based helpers.
- Every store API calls `requireSession()` and enforces:
  - **director**: full access
  - **teacher**: rows related to assigned students / own schedules
- Domain RPCs take explicit `p_actor_id uuid` instead of reading `auth.uid()`.

## Sync and APIs

| Endpoint | Role |
|---|---|
| `POST /api/store/pull` | Select tables (session-filtered) → JSON for `store.ingest` |
| `POST /api/store/mutate` | `{ name, args, result }` — same mutation set as current `persistMutation` |
| `POST /api/bootstrap` | Upsert demo profiles; does not seed students |

- Bootstrap = users only. Callable without session when bootstrapping an empty DB (same role as today’s open bootstrap); does not require Supabase service role.
- After login, existing `seedIfEmpty` flow seeds roster via mutate/API when students table is empty.
- On mutate failure: set `remoteError`, then pull to resync (same UX as today).

### Client module moves

| From | To |
|---|---|
| `lib/supabase/client.ts` | `lib/db/config.ts` + thin client flag helpers |
| `lib/supabase/admin.ts` | removed (bootstrap uses server `pg` + session checks) |
| `lib/supabase/sync.ts` | `lib/db/sync.ts` (fetch-based) |
| `lib/supabase/demo-users.ts` | `lib/db/demo-users.ts` |

## Schema / migrations

- Move and rewrite SQL from `supabase/migrations/` → `db/migrations/`.
- One consolidated init file (fresh DB only; no need to replay Supabase-era incremental history):
  - creates enums/tables without `auth.users`
  - adds `login_id` / `password_hash`
  - rewrites RPCs (`complete_lesson`, `void_lesson`, `apply_hold`, `release_hold`, `create_pass`, `can_access_student`, etc.) to use `p_actor_id`
  - omits RLS policies and `handle_new_user` trigger
- Apply via `npm run db:migrate` (runs `psql "$DATABASE_URL" -f db/migrations/...`).
- No remote Supabase dump.

## Config and cleanup

### Env

- Keep: `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DATABASE_URL`
- Add: `SESSION_SECRET`, `NEXT_PUBLIC_USE_DB`
- Remove: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`

### Remove

- Dependency `@supabase/supabase-js`
- Directory `supabase/` after migrations land in `db/`
- Supabase build args / env from `compose.yaml` and `apps/web/Dockerfile`
- Docs references in `README.md`, `docs/architecture.md`

### Out of scope

- ORM (Prisma/Drizzle)
- Migrating production/remote Supabase data
- CSRF tokens beyond signed httpOnly cookies
- Multi-tenant / multi-academy

## Error handling

- Missing `DATABASE_URL` with `NEXT_PUBLIC_USE_DB=1`: API returns 500 with clear reason; UI shows `remoteError`.
- Invalid/expired session: 401 → client clears user, login screen.
- DB connectivity errors surface as `remoteError` string (no stack to client).

## Testing

- Unit: session sign/verify, password verify, pull row mapping, teacher vs director filter helpers.
- Keep existing `demo-store` Vitest suite.
- Manual smoke: login → pull → complete lesson → refresh still shows data; logout clears session.

## Success criteria

1. App runs against local Postgres with no Supabase env or package.
2. Demo logins work via cookie session.
3. All current `MUTATIONS` persist and survive refresh.
4. Demo mode without `NEXT_PUBLIC_USE_DB` still works offline/in-memory.
