import type { SessionUser } from "@/lib/db/access";
import { getPool } from "@/lib/db/pool";
import type { AcademySettings, Pass, Schedule, Student } from "@/lib/types";

function pgError(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) {
    return String((e as { message: unknown }).message);
  }
  return "db error";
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
      await pool.query(
        `insert into passes (
          id, student_id, teacher_id, months, total_lessons, paid_on, start_on, end_on,
          paid_amount, pay_method, memo, status
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          p.id,
          p.studentId,
          p.teacherId,
          p.months,
          p.totalLessons,
          p.paidOn,
          p.startOn,
          p.endOn,
          p.paidAmount,
          p.payMethod,
          p.memo,
          p.status,
        ],
      );
      return null;
    }
    if (name === "addStudent") {
      const created = result as Student;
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
      await pool.query(
        `insert into schedules (
          id, student_id, teacher_id, weekday, start_time, room, active
        ) values ($1,$2,$3,$4,$5::time,$6,$7)`,
        [
          created.id,
          created.studentId,
          created.teacherId,
          created.weekday,
          created.startTime,
          created.room,
          created.active,
        ],
      );
      return null;
    }
    if (name === "assignTeacher") {
      await pool.query(`update students set teacher_id = $2, updated_at = now() where id = $1`, [
        args[0],
        args[1],
      ]);
      return null;
    }
    if (name === "removeSchedule") {
      await pool.query(`delete from schedules where id = $1`, [args[0]]);
      return null;
    }
    if (name === "updateSchedule") {
      const resultOk = result as { ok: true; schedule: Schedule };
      await pool.query(
        `update schedules set start_time = $2::time, room = $3, teacher_id = $4 where id = $1`,
        [
          args[0],
          resultOk.schedule.startTime,
          resultOk.schedule.room,
          resultOk.schedule.teacherId,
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
      const settings = (result as { ok: true; settings: AcademySettings } | undefined)
        ?.settings;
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
    return null;
  } catch (e) {
    return pgError(e);
  }
}
