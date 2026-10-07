C1 ADDRESSED
C2 ADDRESSED
C3 NOT ADDRESSED — 행 단위 권한 검사는 늘었지만 `createPass` 등은 여전히 위조 가능한 클라이언트 `result`를 신뢰하며, `removeSchedule`/`updateSchedule`은 대상 일정 소유권 대신 학생 접근권만 검사한다.
C4 ADDRESSED
I1 NOT ADDRESSED — 빠른 시작 순서와 컨테이너 DB 호스트는 수정됐지만, `docker compose up --build` 경로에는 여전히 migration 실행 단계가 없어 fresh DB에서 실패한다.
I2 ADDRESSED
I3 ADDRESSED
NEW IMPORTANT — `apps/web/app/api/store/seed/route.ts:16-56`: 학생 수 확인이 transaction 밖이며 lock도 없다. 동시 첫 로그인은 둘 다 빈 DB를 보고 전체 roster를 중복 생성할 수 있다.
NEW IMPORTANT — `apps/web/app/api/bootstrap/route.ts:8-22`: 빈 DB 확인과 profile 삽입들이 원자적이지 않다. 중간 실패 시 일부 profile만 남고 이후 호출은 `skipped`되어 bootstrap이 복구되지 않는다.
Verdict: request-changes
