---
name: infisical
description: Manage project secrets with the Infisical CLI (push/pull .env, inject secrets, init project)
argument-hint: "[push|pull|run|setup|status]"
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

Help the user manage secrets in this project using the Infisical CLI.

## Environment

- `infisical` is installed at `~/.local/bin/infisical` (user-local install, no sudo).
- Self-hosted instance: `https://infisical.dgst.me` (`INFISICAL_API_URL`).
- Project: `stage server` — ID `19693499-1df3-46ec-859f-724970c0e6d0`, envs `dev`/`staging`/`prod`.
- Machine identity auth lives in `~/.config/infisical/machine.env` (`INFISICAL_API_URL`, `INFISICAL_UNIVERSAL_AUTH_CLIENT_ID`, `INFISICAL_UNIVERSAL_AUTH_CLIENT_SECRET`, `PROJECT_ID`). Treat it as opaque — source it, never print it.
- The "stage server" identity is **read-only** on secrets (403 on create/delete). Secret writes go through the Infisical dashboard or a write-enabled identity.
- Helper: `infisical-get <folder/KEY> [env]` (`~/.local/bin/infisical-get`) fetches one secret via the machine identity. Default env: `staging`.
- Secrets are organized **per-service folders under env `staging`** (dev/prod are empty):
  - `/postgres` → `POSTGRES_HOST`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `DB_PORT`
  - `/mariadb` → `MARIADB_HOST`, `MARIADB_PORT`, `MARIADB_USER`, `MARIADB_PASSWORD`, `MARIADB_ROOT_PASSWORD`, `MARIADB_DATABASE`
  - `/minio` → `MINIO_HOST`, `MINIO_PORT`, `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`
  - `/opensearch` → `OPENSEARCH_HOST`, `OPENSEARCH_PORT`
  - `/portainer` → `PORTAINER_ACCESS_TOKEN`
- `*_HOST` values are docker-network names — from this host resolve to `localhost` + published port (5432, 3306, 9000, 9200, 9443).
- To list key names only (never values): `INFISICAL_TOKEN=$TOKEN infisical secrets --env=staging --path=/<folder> --plain | cut -d= -f1`.
- Interactive logins land in `~/.infisical/` (`infisical login` browser flow) — separate from machine auth.
- The project `.env` lives at the repo root and is gitignored. Do not print its values.

## Common operations

- `status`: `infisical --version`, machine.env keys present (names only), `infisical-get` smoke test.
- `pull` / fetch a secret: `infisical-get <folder/KEY> [env]`, e.g. `infisical-get postgres/POSTGRES_PASSWORD`.
- `run`: `set -a; source ~/.config/infisical/machine.env; set +a; infisical run --env=staging --domain="$INFISICAL_API_URL" -- <command>`. Note `infisical run` injects only the root path — for folder secrets use `infisical export --env=staging --path=/<folder>` or per-key `infisical-get`.
- `push` / `setup`: the identity cannot write — direct the user to the dashboard or `infisical login` (interactive) + `secrets set --file=.env` under their user account.

## Rules

- Never print secret values or tokens (JWTs included) to the conversation.
- Never commit `.env`, `machine.env`, or anything under `~/.infisical/`.
- If `infisical` is not on PATH, check `~/.local/bin/infisical`.
