#!/usr/bin/env bash
# Apply db/migrations via node+pg (psql optional).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi
: "${DATABASE_URL:?DATABASE_URL required}"
cd "$ROOT/apps/web"
node --input-type=module <<'EOF'
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const root = path.resolve("../..");
const file = path.join(root, "db/migrations/20260908100000_init.sql");
const sql = fs.readFileSync(file, "utf8");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(sql);
  console.log("migrate ok");
} finally {
  await client.end();
}
EOF
