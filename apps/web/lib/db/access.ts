import { cookies } from "next/headers";
import { sessionSecret } from "./config";
import { getPool } from "./pool";
import { COOKIE_NAME, verifySession } from "./session";

export type SessionUser = {
  userId: string;
  role: "director" | "teacher";
  name: string;
  loginId: string;
};

export function studentWhereClause(
  alias: string,
  actor: { userId: string; role: "director" | "teacher" },
): { sql: string; params: unknown[] } {
  if (actor.role === "director") return { sql: "TRUE", params: [] };
  return {
    sql: `(${alias}.teacher_id = $1 OR EXISTS (
      SELECT 1 FROM schedules sc
      WHERE sc.student_id = ${alias}.id AND sc.teacher_id = $1 AND sc.active
    ))`,
    params: [actor.userId],
  };
}

export class AuthError extends Error {
  status = 401;
  constructor(message: string) {
    super(message);
  }
}

export async function requireSession(): Promise<SessionUser> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) throw new AuthError("unauthorized");
  const parsed = verifySession(token, sessionSecret());
  if (!parsed) throw new AuthError("unauthorized");
  const { rows } = await getPool().query<{
    id: string;
    role: "director" | "teacher";
    name: string;
    login_id: string;
  }>("select id, role, name, login_id from profiles where id = $1", [
    parsed.userId,
  ]);
  const row = rows[0];
  if (!row) throw new AuthError("unauthorized");
  return {
    userId: row.id,
    role: row.role,
    name: row.name,
    loginId: row.login_id,
  };
}
