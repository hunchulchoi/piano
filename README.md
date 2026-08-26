# Piano academy

원장·강사 내부 수강 관리. 모바일 웹(PWA). 학부모·PG·알림톡 없음.

## Quick start

```bash
cp .env.example .env   # 값 채움
cd apps/web && npm i
npm test               # 루트에서도 가능
npm run dev            # http://localhost:3000
```

데모 로그인:
- 강사 `yuna` / `yuna`
- 원장 `director` / `director`

## Env (루트 `.env`)

| 키 | 용도 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 브라우저 클라이언트 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 브라우저 클라이언트 |
| `SUPABASE_SECRET_KEY` | 서버만 (`/api/bootstrap`). **`NEXT_PUBLIC_` 금지** |

env 없으면 in-memory `DemoStore`로 동작.

## DB

`supabase/migrations/*.sql` 시간순 적용 (CLI 또는 SQL Editor).

```bash
npx supabase db query --linked -f supabase/migrations/<file>.sql
```

첫 원장 로그인 시 `/api/bootstrap`이 데모 auth 유저 생성.

## Docs

| 문서 | 내용 |
|---|---|
| [docs/scope.md](docs/scope.md) | v1 범위·화면·역할 |
| [docs/architecture.md](docs/architecture.md) | 스택·도메인·스키마 |
| [docs/design/](docs/design/) | UI 시안 |
| [docs/archive/](docs/archive/) | 초기 설계 초안 |

## Repo

`ssh://git@forgejo.dgst.me:2222/choihunchul/piano.git`
