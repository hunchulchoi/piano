import { NextResponse } from "next/server";
import { sessionSecret } from "@/lib/db/config";
import { getPool } from "@/lib/db/pool";
import { verifyPassword } from "@/lib/db/password";
import { COOKIE_NAME, signSession } from "@/lib/db/session";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { loginId?: string; password?: string };
    const loginId = body.loginId?.trim() ?? "";
    const password = body.password ?? "";
    if (!loginId || !password) {
      return NextResponse.json(
        { ok: false, reason: "missing credentials" },
        { status: 400 },
      );
    }
    const { rows } = await getPool().query<{
      id: string;
      password_hash: string;
      role: "director" | "teacher";
      name: string;
      login_id: string;
    }>(
      "select id, password_hash, role, name, login_id from profiles where login_id = $1",
      [loginId],
    );
    const row = rows[0];
    if (!row || !(await verifyPassword(password, row.password_hash))) {
      return NextResponse.json(
        { ok: false, reason: "invalid credentials" },
        { status: 401 },
      );
    }
    const token = signSession(row.id, sessionSecret());
    const res = NextResponse.json({
      ok: true,
      profile: {
        id: row.id,
        role: row.role,
        name: row.name,
        loginId: row.login_id,
      },
    });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch (e) {
    const reason = e instanceof Error ? e.message : "login failed";
    return NextResponse.json({ ok: false, reason }, { status: 500 });
  }
}
