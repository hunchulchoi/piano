import { NextResponse } from "next/server";
import { DEMO_USERS } from "@/lib/db/demo-users";
import { hashPassword } from "@/lib/db/password";
import { getPool } from "@/lib/db/pool";

export async function POST() {
  try {
    const pool = getPool();
    const { rows } = await pool.query<{ n: number }>(
      "select count(*)::int as n from profiles",
    );
    if ((rows[0]?.n ?? 0) > 0) {
      return NextResponse.json({ ok: true, skipped: true });
    }
    for (const [loginId, spec] of Object.entries(DEMO_USERS)) {
      const passwordHash = await hashPassword(spec.password);
      await pool.query(
        `insert into profiles (login_id, password_hash, role, name)
         values ($1, $2, $3, $4)`,
        [loginId, passwordHash, spec.role, spec.name],
      );
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    const reason = e instanceof Error ? e.message : "bootstrap failed";
    return NextResponse.json({ ok: false, reason }, { status: 500 });
  }
}
