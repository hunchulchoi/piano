import { NextResponse } from "next/server";
import { DEMO_USERS } from "@/lib/db/demo-users";
import { hashPassword } from "@/lib/db/password";
import { getPool } from "@/lib/db/pool";

export async function POST() {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(42001)");
    const { rows } = await client.query<{ n: number }>(
      "select count(*)::int as n from profiles",
    );
    if ((rows[0]?.n ?? 0) > 0) {
      await client.query("commit");
      return NextResponse.json({ ok: true, skipped: true });
    }
    for (const [loginId, spec] of Object.entries(DEMO_USERS)) {
      const passwordHash = await hashPassword(spec.password);
      await client.query(
        `insert into profiles (login_id, password_hash, role, name)
         values ($1, $2, $3, $4)`,
        [loginId, passwordHash, spec.role, spec.name],
      );
    }
    await client.query("commit");
    return NextResponse.json({ ok: true });
  } catch (e) {
    await client.query("rollback");
    const reason = e instanceof Error ? e.message : "bootstrap failed";
    return NextResponse.json({ ok: false, reason }, { status: 500 });
  } finally {
    client.release();
  }
}
