1. Prior open items

- C3 NOT ADDRESSED — 일정 소유권 검사는 추가됐고 `create_pass`가 teacher/status/end date를 서버에서 정하지만, `persistMutation`은 여전히 위조 가능한 `result.pass`에서 student, months, payment date/amount/method, start date, total lessons를 읽어 저장한다.
- I1 NOT ADDRESSED — `migrate` 서비스는 추가됐지만 `node:22-alpine`에는 `bash`가 없다. `bash scripts/db-migrate.sh`가 종료 코드 127로 실패하고 `web`은 시작되지 않는다.
- Seed race ADDRESSED — advisory transaction lock 안에서 empty check와 전체 seed를 실행한다.
- Bootstrap non-atomic ADDRESSED — advisory transaction lock과 단일 transaction이 empty check 및 전체 profile 삽입을 원자화한다.

2. New Critical/Important

- 없음. Compose 실패는 I1의 미해결 사유다.

3. Verdict

request-changes
