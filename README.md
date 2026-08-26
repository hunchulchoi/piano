# Piano academy

모바일 웹앱. 원장/강사 수강·회차·홀딩.

```bash
cd apps/web
npm test
npm run dev
```

`http://localhost:3000`
- 강사 `yuna` / `yuna`
- 원장 `director` / `director`

루트 `.env`:
- `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` → 브라우저 클라이언트
- `SUPABASE_SECRET_KEY` → 서버만 (`/api/bootstrap`이 데모 계정 생성). **절대 `NEXT_PUBLIC_` 붙이지 말 것**

**첫 연결:** SQL Editor에 `supabase/migrations/*.sql` 순서대로 실행. 그다음 `npm run dev` 재시작 → 로그인(원장 먼저). 계정은 secret으로 자동 생성.
