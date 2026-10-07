---
name: minio
description: Manage the MinIO container (S3 API on :9000, console on :9001) — buckets, objects, health
argument-hint: "[status|buckets|ls <bucket>]"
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

Help the user work with the MinIO container.

## Environment

- Container `minio` runs `pgsty/silo` — S3 API on `localhost:9000`, web console on `localhost:9001`.
- No local `mc` client — prefer `docker exec minio mc ...` (container carries its own env vars). Check `docker exec minio which mc` first.

## Credentials — Infisical, env `staging`, folder `/minio`

Keys: `MINIO_HOST`, `MINIO_PORT` (9000), `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`.

```bash
MU=$(infisical-get minio/MINIO_ROOT_USER)
MP=$(infisical-get minio/MINIO_ROOT_PASSWORD)
```

**Host caveat**: `MINIO_HOST` is the docker-network name — from this host use `localhost:9000`. Inside the container, `docker exec` already has `MINIO_ROOT_USER`/`MINIO_ROOT_PASSWORD` in env:

```bash
docker exec minio sh -c 'mc alias set local http://localhost:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" && mc ls local'
```

## Common operations

- `status`: `curl -s http://localhost:9000/minio/health/live` (200 = live); `docker ps --filter name=minio`.
- `buckets`: the alias-set + `mc ls local` command above.
- `ls <bucket>`: `docker exec minio mc ls local/<bucket>`.

## Rules

- Bucket/object deletion is destructive — confirm first.
- Never print credentials; keep them in shell variables or expand inside the container.
