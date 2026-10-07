---
name: cloudflare
description: Manage Cloudflare tunnels with cloudflared and DNS/API tasks for the user's domains
argument-hint: "[tunnel|dns|status]"
allowed-tools:
  - read
  - exec
  - grep
  - glob
---

Help the user with Cloudflare: `cloudflared` tunnels and (optionally) the Cloudflare API.

## Environment

- `cloudflared 2026.10.0` at `~/.local/bin/cloudflared`, already authenticated — origin cert at `~/.cloudflared/cert.pem` (do not expose or move it).
- No tunnels created yet. Locally-managed tunnels keep credentials at `~/.cloudflared/<tunnel-id>.json` — treat that file as a secret, never commit it.
- Traefik already fronts this host on :80/:443 — check for port conflicts before running ingress.

## Named tunnel flow (locally managed)

1. `cloudflared tunnel create <name>` → prints tunnel ID + credentials JSON path
2. Write `~/.cloudflared/config.yml` (`tunnel:`, `credentials-file:`, `ingress:` rules ending with `- service: http_status:404`)
3. `cloudflared tunnel route dns <name> <hostname>` to add the public hostname
4. `cloudflared tunnel run <name>` (foreground) or install as a service for persistence

Alternatively the user may prefer dashboard-managed (token) tunnels — ask which they want.

## Cloudflare API (DNS etc.)

- Needs `CF_API_TOKEN` (and zone ID). Check env first; if missing, ask the user to create a token at dash.cloudflare.com → API Tokens (Zone.DNS edit scope) — do not handle or store it yourself.
- Zone ID lookup: `GET https://api.cloudflare.com/client/v4/zones?name=<domain>` with `Authorization: Bearer $CF_API_TOKEN`.
- DNS record ops via `/zones/<zone_id>/dns_records`.

## Rules

- `tunnel route dns` and record changes are live DNS mutations — confirm hostnames before running.
- Never print cert.pem, tunnel credentials JSON, or API tokens.
