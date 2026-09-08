import { Pool } from "pg";
import { databaseUrl } from "./config";

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) pool = new Pool({ connectionString: databaseUrl() });
  return pool;
}
