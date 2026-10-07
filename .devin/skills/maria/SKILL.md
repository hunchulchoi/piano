---
name: maria
description: Query and manage the MariaDB container (wordpress database) via docker exec
argument-hint: "[query|status|tables]"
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

Help the user work with the MariaDB container.

## Environment

- No local `mariadb`/`mysql` client — go through the container: `docker exec -i mariadb mariadb ...` (`-it` for interactive).
- Container `mariadb` runs `mariadb:11.4`, published on `localhost:3306`, database `wordpress`. Unrelated to the piano app's Postgres.

## Credentials — Infisical, env `staging`, folder `/mariadb`

Keys: `MARIADB_HOST`, `MARIADB_PORT`, `MARIADB_USER` (`wordpress`), `MARIADB_PASSWORD`, `MARIADB_ROOT_PASSWORD`, `MARIADB_DATABASE`.

```bash
MPASS=$(infisical-get mariadb/MARIADB_ROOT_PASSWORD)
docker exec -i mariadb mariadb -u root -p"$MPASS" wordpress -e 'SHOW TABLES;'
```

**Host caveat**: `MARIADB_HOST` is the docker-network name. From this host use `localhost:3306`; `docker exec` bypasses networking anyway. Fallback: expand container env inside the container (`docker exec mariadb sh -c 'mariadb -u root -p"$MARIADB_ROOT_PASSWORD" ...'`) — never echo passwords on the host.

## Common operations

- `status`: `docker exec mariadb sh -c 'mariadb-admin -u root -p"$MARIADB_ROOT_PASSWORD" status'` or `SELECT VERSION(); SHOW DATABASES;`.
- `tables`: `USE wordpress; SHOW TABLES;`
- `query`: `... -e '<sql>'` or pipe a file: `docker exec -i mariadb mariadb -u root -p"$MPASS" wordpress < file.sql`

## Rules

- Read-only by default; confirm before INSERT/UPDATE/DELETE/DDL.
- Never print passwords or tokens.
