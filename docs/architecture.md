# Architecture

## Stack

- **apps/web:** Next.js App Router, Tailwind, Vitest, Lucide, Sonner
- **상태:** `DemoStore` (in-memory) + optional Postgres sync via Next API
- **인증:** httpOnly 세션 쿠키 (`piano_session`) + `profiles.password_hash` / 로컬 데모 프로필

## Domain rules

- 잔여 = `total_lessons − count(done lessons)`. DB에 잔여 컬럼 없음.
- `total_lessons` 기본 = `months × 4`.
- `end_on` 기본 = `start_on + months`. 홀딩 시 `end_on += days`.
- `passes.teacher_id` = 결제 시점 강사 스냅샷.

핵심 순수 함수: `apps/web/lib/domain/`.

## Main tables

```
profiles          id, login_id, password_hash, role, name
students          id, name, phone, guardian_phone, photo_url, memo,
                  teacher_id, status
passes            id, student_id, teacher_id, months, total_lessons,
                  paid_on, start_on, end_on, paid_amount, pay_method,
                  memo, status
lessons           id, pass_id, student_id, teacher_id, taught_at,
                  kind, status, content, note
holds             id, pass_id, days, start_on, end_on, created_by
schedules         id, student_id, teacher_id, weekday, start_time, room, active
academy_settings  rooms, fees, open_weekdays
```

마이그레이션: `db/migrations/` (`npm run db:migrate`).

## Notable app modules

| Path | Role |
|---|---|
| `lib/store/demo-store.ts` | 명령·조회 |
| `lib/db/sync.ts` | 클라 pull / persist (fetch) |
| `lib/db/pull.ts` / `persist.ts` | 서버 동기화 |
| `lib/db/session.ts` | 세션 쿠키 |
| `lib/schedule-draft.ts` | 요일 일괄·공통 시간 동기화 |
| `lib/photo.ts` | 사진 리사이즈·JPEG 압축 |
| `components/plus-one-provider.tsx` | `+1` 수업내용·비고 다이얼로그 |
| `components/weekday-schedule-editor.tsx` | 주간 수업 UI |

## Commands (store / RPC)

| Name | Effect |
|---|---|
| `createPass` | 수강권 생성 |
| `completeLesson` | `+1` (+ content/note) |
| `voidLesson` | 취소 → 잔여 복구 |
| `applyHold` / `releaseHold` | 홀딩 / 해제 |
| `addStudent` / `assignTeacher` | 학생·담당 |
| `addSchedule` / `updateSchedule` / `removeSchedule` | 주간 슬롯 |
| `updateAcademySettings` | 원장 설정 |
