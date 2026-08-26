# Piano Academy MVP Design

**Date:** 2026-08-26  
**Stack:** Next.js App Router + Tailwind + Supabase (SQL ready) + local demo store  
**Form:** Mobile web app (PWA-ready). PC also works.

## Goal

원장·강사 내부 수강 관리. 수기 장부 대체. 학부모 포털·PG·알림 없음.

## Roles

- **director:** 전체 학생·수강권·통계. 학생/수강권/슬롯 등록.
- **teacher:** 본인 `teacher_id` 학생만. 오늘 수업 `+1`, 취소, 홀딩.

운영자(원장)는 앱만 씀. 에디터 없음.

## Data

```
profiles     id, role(director|teacher), name
students     id, name, phone, teacher_id, status(active|archived)
passes       id, student_id, teacher_id, months(1|2|3|6|12),
             total_lessons, paid_on, start_on, end_on,
             paid_amount, memo, status(active|held|expired|cancelled)
lessons      id, pass_id, student_id, teacher_id, taught_at,
             kind(regular|makeup), status(done|void)
holds        id, pass_id, days, start_on, end_on, created_by
schedules    id, student_id, weekday(0-6 Sun=0), start_time, room, active
```

- 잔여 = `total_lessons - count(lessons where status=done)`. 컬럼 저장 금지.
- `total_lessons` 기본값 = `months * 4`.
- `end_on` 기본 = `start_on + months`. `start_on` 기본 = `paid_on`.
- `passes.teacher_id` = 결제 시점 강사 스냅샷.

## Commands (RPC / domain)

| Command | Effect | Reject |
|---|---|---|
| `create_pass` | 수강권 생성 | director only |
| `complete_lesson(pass_id)` | done lesson +1 | 잔여 0, expired, held, cancelled, 강사≠담당 |
| `void_lesson(lesson_id)` | status=void → 잔여 복구 | 이미 void, 권한 |
| `apply_hold(pass_id, days)` | `end_on += days`, status=held, holds row | days < 1, cancelled |

홀딩 해제는 v1 최소: `end_on`은 유지, status를 `active`로 (별도 `release_hold` 또는 hold 기간 종료 시). MVP: hold 적용 후 원장이 status active로 되돌리면 `+1` 가능. `end_on`은 줄어들지 않음.

## Screens

**Teacher (mobile home = 오늘)**
1. Login
2. 오늘 수업 — `schedules.weekday == today`, 시간순, 이름·시간·호실·`+1`
3. 내 학생 — 탭: 전체/재원/만료임박/만료. 잔여, `+1`
4. 학생 상세 — 수강권, 히스토리, 취소, 홀딩, 주간 슬롯
5. 최근 입력 — 최근 done 레슨, 취소

**Director**
- 위 전부 + 전체 학생
- 학생 등록, 강사 지정
- 수강권 등록 (`paid_amount`, `paid_on` 포함)
- 통계: 재원 수, 이번 달 만료 수, 이번 달 `paid_amount` 합

## Out of scope (v1)

알림벨, 공지, 도움말, 결제수단 칩, 매출 대시보드, 강사별 매출, PG, 학부모, 날짜 예외 일정, 호실 충돌, 월 홀딩 쿼터, 보강 UI(kind 필드는 스키마만).

## Demo vs Supabase

- `NEXT_PUBLIC_DEMO=1` (default for local): in-memory store, seed 원장/유나/학생.
- Supabase: `supabase/migrations` SQL + RLS. Env 있으면 전환.

## Seed

- 원장, 강사 유나
- 학생 4~6명, 활성 수강권, 주간 슬롯(오늘 포함), 일부 잔여 적음
