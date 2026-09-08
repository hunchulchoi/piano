#!/usr/bin/env bash
# Apply pending db/migrations/*.sql via node+pg (tracks schema_migrations).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi
: "${DATABASE_URL:?DATABASE_URL required}"
if [[ ! -d "$ROOT/apps/web/node_modules/pg" ]]; then
  echo "install apps/web deps first: cd apps/web && npm i" >&2
  exit 1
fi
cd "$ROOT/apps/web"
node --input-type=module <<'EOF'
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const root = path.resolve("../..");
const dir = path.join(root, "db/migrations");
const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort();
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(`
    create table if not exists public.schema_migrations (
      id text primary key,
      applied_at timestamptz not null default now()
    )
  `);
  for (const file of files) {
    const { rows } = await client.query(
      "select 1 from schema_migrations where id = $1",
      [file],
    );
    if (rows.length) {
      console.log("skip", file);
      continue;
    }
    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query(
        "insert into schema_migrations (id) values ($1)",
        [file],
      );
      await client.query("commit");
      console.log("applied", file);
    } catch (e) {
      await client.query("rollback");
      throw e;
    }
  }
  console.log("migrate ok");
} finally {
  await client.end();
}
EOF
