---
name: postgres
description: Query and manage the project's PostgreSQL database (schema, data checks, migrations)
argument-hint: "[query|schema|migrate|status]"
allowed-tools:
  - read
  - exec
  - grep
  - glob
permissions:
  deny:
    - Read(**/.env)
    - Read(/home/choi/.config/infisical/**)
---

Help the user work with the project's PostgreSQL database.

## Environment

- `psql 18.6` at `~/.local/bin/psql` (wrapper setting `LD_LIBRARY_PATH` to `~/.local/pgsql`). Also: `pg_dump`, `pg_restore`, `pg_isready`, `createdb`, `dropdb`.
- Postgres 18 runs in the `postgres` Docker container; app database `pianist`.
- Migrations: `db/migrations/` via `npm run db:migrate`. App uses DB only when `NEXT_PUBLIC_USE_DB=1`.

## Credentials — Infisical, env `staging`, folder `/postgres`

Keys: `POSTGRES_HOST`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `DB_PORT`.

```bash
PGPASS=$(infisical-get postgres/POSTGRES_PASSWORD)
PGUSER=$(infisical-get postgres/POSTGRES_USER)
PGPASSWORD="$PGPASS" psql -h localhost -p 5432 -U "$PGUSER" -d pianist -c '...'
```

**Host caveat**: Infisical stores docker-network names (`postgres`). Those only resolve inside the container network — from this host always use `localhost` + the published port (`5432`). Same for every service.

For the local dev container, `set -a; source .env; set +a` + `psql "$DATABASE_URL"` is an acceptable fallback — never print the value.

## Common operations

- `status`: `pg_isready -h localhost -p 5432`, then `\l`.
- `schema`: `\dt`, `\d <table>`; canonical schema in `db/migrations/20260908100000_init.sql`.
- `query`: `psql -c "..."` or `-f file.sql` — read-only by default.
- `migrate`: `npm run db:migrate`.

## Rules

- Read-only by default; confirm before INSERT/UPDATE/DELETE/DDL.
- Never echo DSNs, passwords, or tokens; keep them in shell variables.
