# Piano Academy MVP Implementation Plan

> **For agentic workers:** Execute task-by-task. Domain logic uses TDD (Red-Green-Refactor). UI verified in browser.

**Goal:** 원장·강사가 폰 브라우저에서 학생 수강권 잔여를 `+1`/취소/홀딩하고, 오늘 수업(시간·호실)을 보는 웹앱.

**Architecture:** Next.js App Router UI. Pure domain functions in `lib/domain` (tested). `DemoStore` in-memory for local. SQL migrations for Supabase later.

**Tech Stack:** Next.js, TypeScript, Tailwind, Vitest, optional Supabase.

## Global Constraints

- Korean UI copy
- Mobile-first, purple accent
- No notification bell, no PG, no date-exception schedule
- Remaining lessons never stored as source of truth
- Do not commit unless user asks

---

### Task 1: Scaffold `apps/web`

- Create Next.js app with TS, Tailwind, App Router
- Add Vitest
- Path alias `@/*`

### Task 2: Domain TDD

Files:
- `apps/web/lib/domain/*.ts`
- `apps/web/lib/domain/*.test.ts`

Behaviors: remaining, defaultTotalLessons, addMonths, applyHold, canCompleteLesson, isScheduledToday.

### Task 3: Types + DemoStore + seed

Commands: createPass, completeLesson, voidLesson, applyHold, CRUD student/schedule.

### Task 4: Auth + shell UI

Demo login. Role gate. Nav: 오늘 / 학생 / (director) 통계.

### Task 5: Today + students + detail

+1, void, hold, weekly slot, pass create.

### Task 6: Supabase SQL migration (not required to run UI)

`supabase/migrations/20260826120000_init.sql`

### Task 7: Verify

Vitest all green. Browser: login teacher → today +1 → remaining drops → void restores → hold blocks +1.
