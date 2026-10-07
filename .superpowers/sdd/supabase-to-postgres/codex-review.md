# Codex review: Supabase to direct Postgres

## Scope and verdict

Reviewed the supplied spec, implementation plan, review package, and the committed branch range based at `8df7f917c56eade3b1b885395eabe45a2398ef68`. The full base hash in the request ends in `f66` and does not resolve; the repository's `8df7f91` commit ends in `f68` and is clearly the intended base.

Verdict: **request changes**.

Core pieces exist: Supabase package and source directories are removed, profiles contain bcrypt hashes, HMAC cookies back the session, API pull/mutate routes use `pg`, and no-flag demo mode remains. However, the committed branch does not type-check on its own, bootstrap permits unauthenticated credential resets, and most mutation handlers do not enforce server-side authorization.

## Critical findings

### C1. The committed branch is incomplete and cannot build

Locations:

- `apps/web/lib/app-context.tsx:175-182`
- `apps/web/lib/db/persist.ts:103-140`
- `apps/web/lib/db/pull.ts:212-220`
- `apps/web/lib/db/sync.ts:163-181`
- `apps/web/lib/store/demo-store.ts`
- `apps/web/lib/types.ts`

The reviewed commits call `DemoStore.updateProfileName`, pass `teacherId` to `completeLesson` and `addSchedule`, and read/write `Schedule.teacherId`. At `HEAD`, `DemoStore` has no `updateProfileName`, those method inputs do not accept `teacherId`, and `Schedule` has no `teacherId`. Supporting edits exist only as uncommitted working-tree changes and are absent from the review range/package.

This produces TypeScript errors in the committed branch. Even if type checking were bypassed, normal UI-created schedules do not contain `teacherId`; `persistMutation` sends `undefined` for the migration's `schedules.teacher_id NOT NULL` column, so schedule creation fails.

Fix: include the required `DemoStore`, type, call-site, and tests in the branch, then verify a clean-checkout build. Ensure every schedule creation path derives a valid teacher on the server rather than trusting an optional client field.

### C2. Public bootstrap resets all demo account credentials

Location: `apps/web/app/api/bootstrap/route.ts:6-20`

`POST /api/bootstrap` has no session or empty-database guard. Its conflict branch overwrites `password_hash`, `role`, and `name` for every demo profile. `bootstrapAuth` invokes it before every login. Any unauthenticated caller can therefore reset the director password to the published default and take over the application after bootstrap.

The spec allows unauthenticated bootstrap only while bootstrapping an empty database. It does not authorize a permanent public password-reset endpoint.

Fix: perform bootstrap atomically only when `profiles` is empty. Once any profile exists, reject unauthenticated calls; if an authenticated director needs a repair path, do not overwrite existing password hashes by default. Remove unconditional bootstrap from every login.

### C3. Store mutations trust forged client state and bypass role/row authorization

Location: `apps/web/lib/db/persist.ts:57-143`

The route authenticates a session, but `createPass`, `addStudent`, `addSchedule`, `assignTeacher`, `removeSchedule`, and `updateSchedule` do not authorize the actor against the target row. They also trust client-supplied `result` objects for IDs, teacher IDs, status, dates, amounts, and other persisted fields.

A teacher can call `/api/store/mutate` directly to:

- reassign any student, although `assignTeacher` is director-only in `DemoStore`;
- delete or edit any schedule by ID;
- insert a student or schedule for another teacher;
- create a pass for an inaccessible student with arbitrary server-relevant values.

Client-side `DemoStore` checks are not a security boundary. This violates the locked requirement that teacher access be limited to assigned students and own schedules.

Fix: validate each mutation payload on the server and derive persisted values from authoritative database rows. Enforce director-only operations explicitly. Use `can_access_student` or equivalent guarded SQL for row operations, call `create_pass` instead of inserting a trusted client result, and reject unknown mutation names.

### C4. Client-side seeding can leave a teacher authenticated as director

Locations:

- `apps/web/lib/db/sync.ts:97-190`
- `apps/web/lib/app-context.tsx:138-157`

`seedIfEmpty` replaces the current cookie by logging in with the published director credentials. Most error returns after that login do not restore the original session. The caller records `seedErr` but continues, refreshes, calls `/api/auth/me`, and accepts whichever profile the cookie now identifies. A partial seed or transient DB error during teacher login can therefore leave the browser authenticated and displayed as director.

Fix: move first-run seeding to one server-side, idempotent transaction authorized by bootstrap state. Never switch browser identity to seed data. At minimum, restore the original session in `finally` and abort login on any seed error, but server-side seeding is safer.

## Important findings

### I1. The documented fresh-DB and Compose paths do not work as written

Locations:

- `README.md:6-11`
- `scripts/db-migrate.sh:12-16`
- `.env.example:2-9`
- `compose.yaml:23-27`

Quick start runs `npm run db:migrate` before installing `apps/web` dependencies, while the migration script imports `pg` from `apps/web/node_modules`. A clean checkout therefore fails before migration.

Compose passes `.env`'s `DATABASE_URL` unchanged to the web container. The example URL uses `localhost`, which points to the web container rather than the `db` service. Compose also has no migration service or startup migration, while README presents `docker compose up --build` as sufficient.

Fix: install dependencies before migration, or give the root migration runner its own declared dependency. For Compose, construct/use a URL with host `db` and run migration explicitly or through a one-shot migration service before starting web.

### I2. Expired sessions do not clear client authentication state

Locations:

- `apps/web/lib/db/sync.ts:11-39`
- `apps/web/lib/app-context.tsx:89-106`

Pull and mutate convert HTTP 401 into the string `"unauthorized"`, but `refresh` only sets `remoteError`. An already-rendered user remains logged in after expiry or server-side account removal, contrary to the spec's requirement to clear the user and return to login.

Fix: preserve status information in the sync API and centralize 401 handling so it clears `user`, clears local store/session state as appropriate, and redirects or renders login.

### I3. Lesson completion is vulnerable to concurrent over-consumption

Location: `db/migrations/20260908100000_init.sql:166-193`

`complete_lesson` reads the remaining count and then inserts without locking the pass or otherwise serializing completions. Two concurrent requests can both observe one remaining lesson and both insert, exceeding `total_lessons`.

Fix: lock the pass row with `SELECT ... FOR UPDATE` before checking remaining lessons, or enforce the invariant through an equivalent transaction-safe mechanism.

## Minor findings

- `apps/web/app/login/page.tsx:21,87` still shows “Supabase” in user-facing errors and account text, so full cleanup is incomplete.
- Required design test coverage is missing for pull row mapping and API-level authorization. Current access tests only assert a SQL fragment and would not catch the mutation bypasses.
- `apps/web/lib/db/persist.ts:174` silently reports success for unknown mutation names; return a bad-payload error instead.
- API routes expose raw database error messages to clients. Map known domain errors and log internal DB details server-side.

## Spec compliance summary

- Full Supabase removal: **partial**. Package and implementation directories are removed, but user-facing references remain.
- Session cookie and `password_hash`: **implemented**, with unsafe bootstrap lifecycle.
- DemoStore plus pull/mutate APIs: **implemented structurally**, but committed interfaces are incomplete and mutation authorization is missing.
- `pg` plus SQL only: **implemented**.
- Fresh DB, bootstrap, and seed: **not safely/operationally complete**.
- `NEXT_PUBLIC_USE_DB=1`: **implemented**.
- Demo mode without flag: **preserved**.
- Director/teacher authorization: **not compliant**.
- Invalid-session behavior: **not compliant**.
