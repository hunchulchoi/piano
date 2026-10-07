---
name: opensearch
description: Query and manage the OpenSearch cluster (opensearch-nori :9200, dashboards :5601)
argument-hint: "[status|indices|search <index>]"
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

Help the user work with the OpenSearch cluster.

## Environment

- `opensearch-nori` container (OpenSearch 2.18.0 + nori Korean analyzer) on `localhost:9200` (REST) and `:9600` (perf analyzer).
- `opensearch-dashboards` on `localhost:5601`.
- `DISABLE_SECURITY_PLUGIN` is set — the API answers without auth on localhost.

## Credentials — Infisical, env `staging`, folder `/opensearch`

Keys: `OPENSEARCH_HOST`, `OPENSEARCH_PORT` (9200). No auth keys — security plugin is disabled.

**Host caveat**: `OPENSEARCH_HOST` is the docker-network name (`opensearch-nori`) — from this host use `localhost:9200`.

## Common operations

- `status`: `curl -s http://localhost:9200` (cluster info), `curl -s http://localhost:9200/_cluster/health?pretty`.
- `indices`: `curl -s http://localhost:9200/_cat/indices?v`.
- `search <index>`: `curl -s "http://localhost:9200/<index>/_search?pretty"` or `curl -s -XPOST "http://localhost:9200/<index>/_search?pretty" -H 'Content-Type: application/json' -d @file.json`.
- Analyzer check: `POST /<index>/_analyze` with `{"analyzer":"nori","text":"..."}`.

## Rules

- Index deletion (`DELETE /<index>`) is destructive — confirm first.
- If auth ever gets enabled, expect `OPENSEARCH_USER`/`OPENSEARCH_PASSWORD` keys in Infisical and use `curl -u`.
