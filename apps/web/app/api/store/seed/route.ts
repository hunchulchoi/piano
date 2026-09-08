import { NextResponse } from "next/server";
import { AuthError, requireSession } from "@/lib/db/access";
import { getPool } from "@/lib/db/pool";
import { addCalendarMonths, defaultTotalLessons } from "@/lib/domain";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function isoWeekday(isoDate: string): number {
  return new Date(`${isoDate}T12:00:00`).getDay();
}

export async function POST() {
  try {
    await requireSession();
    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query("select pg_advisory_xact_lock(42002)");
      const { rows: countRows } = await client.query<{ n: number }>(
        "select count(*)::int as n from students",
      );
      if ((countRows[0]?.n ?? 0) > 0) {
        await client.query("commit");
        return NextResponse.json({ ok: true, skipped: true });
      }

      const { rows: profiles } = await client.query<{
        id: string;
        name: string;
        role: string;
        login_id: string;
      }>("select id, name, role, login_id from profiles");

      const byLogin = new Map(profiles.map((p) => [p.login_id, p]));
      const yuna = byLogin.get("yuna");
      const minsu = byLogin.get("minsu");
      const director = profiles.find((p) => p.role === "director");
      if (!yuna || !minsu || !director) {
        await client.query("rollback");
        return NextResponse.json(
          { ok: false, reason: "profiles missing — run bootstrap first" },
          { status: 400 },
        );
      }

      const today = todayIso();
      const weekday = isoWeekday(today);
      const roster = [
        { name: "정인", phone: "010-1010-2020", teacherId: yuna.id, months: 3 as const, startTime: "10:00", room: "홀", extraDone: 10, payMethod: "card", memo: "신규 등록" },
        { name: "김서연", phone: "010-1111-2222", teacherId: yuna.id, months: 2 as const, startTime: "14:00", room: "레슨실1", extraDone: 3, payMethod: "cash", memo: "기존 수강생" },
        { name: "이도윤", phone: "010-2222-3333", teacherId: yuna.id, months: 6 as const, startTime: "15:00", room: "레슨실1", extraDone: 8, payMethod: "card", memo: "신규 등록" },
        { name: "박하은", phone: "010-3333-4444", teacherId: yuna.id, months: 1 as const, startTime: "16:00", room: "레슨실2", extraDone: 1, payMethod: "cash", memo: "체험 후 등록" },
        { name: "최민준", phone: "010-4444-5555", teacherId: minsu.id, months: 12 as const, startTime: "11:00", room: "홀", extraDone: 4, payMethod: "card", memo: "신규 등록" },
      ];

      for (const row of roster) {
        const studentRes = await client.query<{ id: string }>(
          `insert into students (name, phone, teacher_id)
           values ($1,$2,$3) returning id`,
          [row.name, row.phone, row.teacherId],
        );
        const studentId = studentRes.rows[0].id;
        const startOn = addCalendarMonths(today, -row.months);
        const passRes = await client.query<{ id: string }>(
          `select id from create_pass(
             $1::uuid, $2::uuid, $3::int, $4::date, $5::int, $6, $7, $8::date, $9::int
           )`,
          [
            director.id,
            studentId,
            row.months,
            today,
            row.months * 120000,
            row.memo,
            row.payMethod,
            startOn,
            defaultTotalLessons(row.months),
          ],
        );
        const passId = passRes.rows[0].id;
        for (let i = 0; i < row.extraDone; i++) {
          await client.query(
            `select * from complete_lesson($1::uuid, $2::uuid, '', '', $3::uuid)`,
            [director.id, passId, row.teacherId],
          );
        }
        await client.query(
          `insert into schedules (student_id, teacher_id, weekday, start_time, room, active)
           values ($1,$2,$3,$4::time,$5,true)`,
          [studentId, row.teacherId, weekday, row.startTime, row.room],
        );
      }
      await client.query("commit");
      return NextResponse.json({ ok: true });
    } catch (e) {
      await client.query("rollback");
      throw e;
    } finally {
      client.release();
    }
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json(
        { ok: false, reason: e.message },
        { status: 401 },
      );
    }
    const reason = e instanceof Error ? e.message : "seed failed";
    return NextResponse.json({ ok: false, reason }, { status: 500 });
  }
}
