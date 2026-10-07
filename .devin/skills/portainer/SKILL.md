---
name: portainer
description: Manage local Docker via the Portainer CE API (endpoints, stacks, containers)
argument-hint: "[status|containers|stacks]"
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

Help the user manage Docker through the local Portainer instance.

## Environment

- Portainer CE `2.45.1` in the `portainer` container; API `https://localhost:9443/api` (self-signed — `curl -k`), also `http://localhost:9002/api`.
- Sanity check: `curl -sk https://localhost:9443/api/status`.
- Plain `docker` CLI works locally — prefer it for simple ps/logs/exec; use the API for stacks/endpoints/UI parity.

## Credentials — Infisical, env `staging`, folder `/portainer`

Key: `PORTAINER_ACCESS_TOKEN`.

```bash
PT=$(infisical-get portainer/PORTAINER_ACCESS_TOKEN)
curl -sk -H "X-API-Key: $PT" https://localhost:9443/api/endpoints
```

## Common operations

- `status`: `/api/status` + `/api/endpoints` list.
- `containers`: `GET /api/endpoints/<id>/docker/containers/json?all=1` — resolve the endpoint id via `/api/endpoints` first.
- `stacks`: `GET /api/stacks`; deploy compose via `POST /api/stacks?type=2&method=file&endpointId=<id>` — show payload before sending.

## Rules

- Container stop/remove and stack delete are destructive — confirm first.
- Never print tokens or JWTs.
