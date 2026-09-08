# Piano academy

원장·강사 내부 수강 관리. 모바일 웹(PWA). 학부모·PG·알림톡 없음.

## Quick start

```bash
cp .env.example .env   # DATABASE_URL, SESSION_SECRET 채움
npm run db:migrate
cd apps/web && npm i
npm test               # 루트에서도 가능
npm run dev            # http://localhost:3000
```

`NEXT_PUBLIC_USE_DB=1`이면 Postgres. 없으면 in-memory `DemoStore`.

데모 로그인:
- 강사 `yuna` / `yuna` (또는 `yuna1234`)
- 원장 `director` / `director`

## Env (루트 `.env`)

| 키 | 용도 |
|---|---|
| `NEXT_PUBLIC_USE_DB` | `1`이면 원격 Postgres 모드 |
| `DATABASE_URL` | Postgres 연결 (서버만) |
| `SESSION_SECRET` | 세션 쿠키 HMAC (서버만) |
| `POSTGRES_*` | Compose/로컬 DB 편의 변수 |

## Docker Compose

```bash
docker compose up --build
```

`db`(Postgres 16) + `web`. 포트: `PORT=8080 docker compose up --build`.

```bash
docker compose down
```

## DB

```bash
npm run db:migrate
```

스키마: `db/migrations/20260908100000_init.sql`.

첫 로그인 시 `/api/bootstrap`이 데모 profiles(비밀번호 해시) 생성. 학생 시드는 로그인 후 자동.

## Docs

| 문서 | 내용 |
|---|---|
| [docs/scope.md](docs/scope.md) | v1 범위·화면·역할 |
| [docs/architecture.md](docs/architecture.md) | 스택·도메인·스키마 |
| [docs/design/](docs/design/) | UI 시안 |
| [docs/archive/](docs/archive/) | 초기 설계 초안 |
| [docs/superpowers/specs/2026-09-08-supabase-to-postgres-design.md](docs/superpowers/specs/2026-09-08-supabase-to-postgres-design.md) | Postgres 전환 설계 |

## Repo

`ssh://git@forgejo.dgst.me:2222/choihunchul/piano.git`
