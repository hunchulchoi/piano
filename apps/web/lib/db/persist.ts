import type { SessionUser } from "@/lib/db/access";
import { getPool } from "@/lib/db/pool";
import type { AcademySettings, Pass, Schedule, Student } from "@/lib/types";

function pgError(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) {
    return String((e as { message: unknown }).message);
  }
  return "db error";
}

async function assertStudentAccess(
  actor: SessionUser,
  studentId: string,
): Promise<string | null> {
  if (actor.role === "director") return null;
  const { rows } = await getPool().query<{ ok: boolean }>(
    `select public.can_access_student($1::uuid, $2::uuid) as ok`,
    [actor.userId, studentId],
  );
  return rows[0]?.ok ? null : "forbidden";
}

export async function persistMutation(
  actor: SessionUser,
  name: string,
  args: unknown[],
  result?: unknown,
): Promise<string | null> {
  const pool = getPool();
  try {
    if (name === "completeLesson") {
      const extra =
        (args[2] as
          | { content?: string; note?: string; teacherId?: string }
          | undefined) ?? {};
      await pool.query(
        `select * from complete_lesson($1::uuid, $2::uuid, $3, $4, $5::uuid)`,
        [
          actor.userId,
          args[0],
          extra.content ?? "",
          extra.note ?? "",
          extra.teacherId ?? null,
        ],
      );
      return null;
    }
    if (name === "voidLesson") {
      await pool.query(`select void_lesson($1::uuid, $2::uuid)`, [
        actor.userId,
        args[0],
      ]);
      return null;
    }
    if (name === "applyHold") {
      await pool.query(
        `select * from apply_hold($1::uuid, $2::uuid, $3::int)`,
        [actor.userId, args[0], args[1]],
      );
      return null;
    }
    if (name === "releaseHold") {
      await pool.query(`select * from release_hold($1::uuid, $2::uuid)`, [
        actor.userId,
        args[0],
      ]);
      return null;
    }
    if (name === "createPass") {
      const created = result as { ok: true; pass: Pass } | undefined;
      const p = created?.pass;
      if (!p) return "no pass result";
      const denied = await assertStudentAccess(actor, p.studentId);
      if (denied) return denied;
      const months = p.months;
      if (![1, 2, 3, 6, 12].includes(months)) return "bad_months";
      const payMethod = p.payMethod === "cash" ? "cash" : "card";
      const totalLessons =
        Number.isFinite(p.totalLessons) && p.totalLessons > 0
          ? Math.floor(p.totalLessons)
          : months * 4;
      const paidAmount =
        Number.isFinite(p.paidAmount) && p.paidAmount >= 0
          ? Math.floor(p.paidAmount)
          : 0;
      await pool.query(
        `select * from create_pass(
           $1::uuid, $2::uuid, $3::int, $4::date, $5::int, $6, $7, $8::date, $9::int
         )`,
        [
          actor.userId,
          p.studentId,
          months,
          p.paidOn,
          paidAmount,
          String(p.memo ?? ""),
          payMethod,
          p.startOn,
          totalLessons,
        ],
      );
      return null;
    }
    if (name === "addStudent") {
      const created = result as Student;
      if (actor.role !== "director" && created.teacherId !== actor.userId) {
        return "forbidden";
      }
      await pool.query(
        `insert into students (
          id, name, phone, guardian_phone, photo_url, memo, teacher_id, status
        ) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          created.id,
          created.name,
          created.phone,
          created.guardianPhone,
          created.photoUrl,
          created.memo,
          created.teacherId,
          created.status,
        ],
      );
      return null;
    }
    if (name === "addSchedule") {
      const created = result as Schedule;
      const denied = await assertStudentAccess(actor, created.studentId);
      if (denied) return denied;
      const { rows } = await pool.query<{ teacher_id: string }>(
        `select teacher_id from students where id = $1`,
        [created.studentId],
      );
      const student = rows[0];
      if (!student) return "no_student";
      const teacherId =
        actor.role === "director"
          ? created.teacherId || student.teacher_id
          : actor.userId;
      await pool.query(
        `insert into schedules (
          id, student_id, teacher_id, weekday, start_time, room, active
        ) values ($1,$2,$3,$4,$5::time,$6,$7)`,
        [
          created.id,
          created.studentId,
          teacherId,
          created.weekday,
          created.startTime,
          created.room,
          created.active,
        ],
      );
      return null;
    }
    if (name === "assignTeacher") {
      if (actor.role !== "director") return "forbidden";
      await pool.query(
        `update students set teacher_id = $2, updated_at = now() where id = $1`,
        [args[0], args[1]],
      );
      return null;
    }
    if (name === "removeSchedule") {
      const { rows } = await pool.query<{
        student_id: string;
        teacher_id: string;
      }>(`select student_id, teacher_id from schedules where id = $1`, [
        args[0],
      ]);
      const schedule = rows[0];
      if (!schedule) return "no_schedule";
      const denied = await assertStudentAccess(actor, schedule.student_id);
      if (denied) return denied;
      if (actor.role !== "director" && schedule.teacher_id !== actor.userId) {
        return "forbidden";
      }
      await pool.query(`delete from schedules where id = $1`, [args[0]]);
      return null;
    }
    if (name === "updateSchedule") {
      const resultOk = result as { ok: true; schedule: Schedule };
      const { rows } = await pool.query<{
        student_id: string;
        teacher_id: string;
      }>(`select student_id, teacher_id from schedules where id = $1`, [
        args[0],
      ]);
      const schedule = rows[0];
      if (!schedule) return "no_schedule";
      const denied = await assertStudentAccess(actor, schedule.student_id);
      if (denied) return denied;
      if (actor.role !== "director" && schedule.teacher_id !== actor.userId) {
        return "forbidden";
      }
      let teacherId = schedule.teacher_id;
      if (resultOk.schedule.teacherId !== schedule.teacher_id) {
        if (actor.role !== "director") return "forbidden";
        teacherId = resultOk.schedule.teacherId;
      }
      await pool.query(
        `update schedules set start_time = $2::time, room = $3, teacher_id = $4 where id = $1`,
        [
          args[0],
          resultOk.schedule.startTime,
          resultOk.schedule.room,
          teacherId,
        ],
      );
      return null;
    }
    if (name === "updateProfileName") {
      const profileId = args[0] as string;
      if (actor.role !== "director" && profileId !== actor.userId) {
        return "forbidden";
      }
      const updated = result as { ok: true; profile: { name: string } };
      await pool.query(
        `update profiles set name = $2, updated_at = now() where id = $1`,
        [profileId, updated.profile.name],
      );
      return null;
    }
    if (name === "updateAcademySettings") {
      if (actor.role !== "director") return "forbidden";
      const settings = (
        result as { ok: true; settings: AcademySettings } | undefined
      )?.settings;
      if (!settings) return "no settings result";
      await pool.query(
        `insert into academy_settings (id, rooms, fees, open_weekdays, updated_at)
         values (1, $1, $2::jsonb, $3, now())
         on conflict (id) do update set
           rooms = excluded.rooms,
           fees = excluded.fees,
           open_weekdays = excluded.open_weekdays,
           updated_at = now()`,
        [settings.rooms, JSON.stringify(settings.fees), settings.openWeekdays],
      );
      return null;
    }
    return `unknown mutation: ${name}`;
  } catch (e) {
    return pgError(e);
  }
}
