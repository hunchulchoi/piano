import { normalizeAcademySettings } from "@/lib/academy-settings";
import type { SessionUser } from "@/lib/db/access";
import { studentWhereClause } from "@/lib/db/access";
import { getPool } from "@/lib/db/pool";
import type {
  AcademySettings,
  Hold,
  Lesson,
  Pass,
  PayMethod,
  Schedule,
  Student,
} from "@/lib/types";

export type PullPayload = {
  profiles: {
    id: string;
    role: "director" | "teacher";
    name: string;
    loginId: string;
    password: string;
  }[];
  students: Student[];
  passes: Pass[];
  lessons: Lesson[];
  holds: Hold[];
  schedules: Schedule[];
  settings?: AcademySettings;
};

export async function pullStoreData(actor: SessionUser): Promise<PullPayload> {
  const pool = getPool();
  const where = studentWhereClause("s", actor);

  const profilesRes = await pool.query<{
    id: string;
    role: "director" | "teacher";
    name: string;
    login_id: string;
  }>("select id, role, name, login_id from profiles order by name");

  const studentsRes = await pool.query<{
    id: string;
    name: string;
    phone: string;
    guardian_phone: string;
    photo_url: string;
    memo: string;
    teacher_id: string;
    status: "active" | "archived";
  }>(`select s.id, s.name, s.phone, s.guardian_phone, s.photo_url, s.memo,
            s.teacher_id, s.status
     from students s where ${where.sql}`, where.params);

  const studentIds = studentsRes.rows.map((r) => r.id);
  const idFilter =
    actor.role === "director"
      ? { sql: "TRUE", params: [] as unknown[] }
      : studentIds.length
        ? {
            sql: `student_id = any($1::uuid[])`,
            params: [studentIds] as unknown[],
          }
        : { sql: "FALSE", params: [] as unknown[] };

  const [passesRes, lessonsRes, holdsRes, schedulesRes, settingsRes] =
    await Promise.all([
      pool.query<{
        id: string;
        student_id: string;
        teacher_id: string;
        months: 1 | 2 | 3 | 6 | 12;
        total_lessons: number;
        paid_on: string;
        start_on: string;
        end_on: string;
        paid_amount: number;
        pay_method: PayMethod;
        memo: string;
        status: Pass["status"];
      }>(
        `select id, student_id, teacher_id, months, total_lessons, paid_on::text,
                start_on::text, end_on::text, paid_amount, pay_method, memo, status
         from passes where ${idFilter.sql}`,
        idFilter.params,
      ),
      pool.query<{
        id: string;
        pass_id: string;
        student_id: string;
        teacher_id: string;
        taught_at: Date;
        kind: Lesson["kind"];
        status: Lesson["status"];
        content: string;
        note: string;
      }>(
        `select id, pass_id, student_id, teacher_id, taught_at, kind, status, content, note
         from lessons where ${idFilter.sql}`,
        idFilter.params,
      ),
      pool.query<{
        id: string;
        pass_id: string;
        days: number;
        start_on: string;
        end_on: string;
        created_by: string;
      }>(
        actor.role === "director"
          ? `select h.id, h.pass_id, h.days, h.start_on::text, h.end_on::text, h.created_by
             from holds h`
          : `select h.id, h.pass_id, h.days, h.start_on::text, h.end_on::text, h.created_by
             from holds h
             join passes p on p.id = h.pass_id
             where p.student_id = any($1::uuid[])`,
        actor.role === "director" ? [] : [studentIds],
      ),
      pool.query<{
        id: string;
        student_id: string;
        teacher_id: string;
        weekday: number;
        start_time: string;
        room: string;
        active: boolean;
      }>(
        `select id, student_id, teacher_id, weekday, start_time::text, room, active
         from schedules where ${idFilter.sql}`,
        idFilter.params,
      ),
      pool.query<{
        rooms: string[];
        fees: AcademySettings["fees"];
        open_weekdays: number[];
      }>(
        `select rooms, fees, open_weekdays from academy_settings where id = 1`,
      ),
    ]);

  const settingsRow = settingsRes.rows[0];
  const settings = settingsRow
    ? normalizeAcademySettings({
        rooms: settingsRow.rooms,
        fees: settingsRow.fees,
        openWeekdays: settingsRow.open_weekdays,
      })
    : undefined;

  return {
    profiles: profilesRes.rows.map((p) => ({
      id: p.id,
      role: p.role,
      name: p.name,
      loginId: p.login_id,
      password: "",
    })),
    students: studentsRes.rows.map(
      (s): Student => ({
        id: s.id,
        name: s.name,
        phone: s.phone,
        guardianPhone: s.guardian_phone ?? "",
        photoUrl: s.photo_url ?? "",
        memo: s.memo ?? "",
        teacherId: s.teacher_id,
        status: s.status,
      }),
    ),
    passes: passesRes.rows.map(
      (row): Pass => ({
        id: row.id,
        studentId: row.student_id,
        teacherId: row.teacher_id,
        months: row.months,
        totalLessons: row.total_lessons,
        paidOn: row.paid_on,
        startOn: row.start_on,
        endOn: row.end_on,
        paidAmount: row.paid_amount,
        payMethod: row.pay_method ?? "card",
        memo: row.memo ?? "",
        status: row.status,
      }),
    ),
    lessons: lessonsRes.rows.map(
      (l): Lesson => ({
        id: l.id,
        passId: l.pass_id,
        studentId: l.student_id,
        teacherId: l.teacher_id,
        taughtAt:
          l.taught_at instanceof Date
            ? l.taught_at.toISOString()
            : String(l.taught_at),
        kind: l.kind,
        status: l.status,
        content: l.content ?? "",
        note: l.note ?? "",
      }),
    ),
    holds: holdsRes.rows.map(
      (h): Hold => ({
        id: h.id,
        passId: h.pass_id,
        days: h.days,
        startOn: h.start_on,
        endOn: h.end_on,
        createdBy: h.created_by,
      }),
    ),
    schedules: schedulesRes.rows.map(
      (s): Schedule => ({
        id: s.id,
        studentId: s.student_id,
        teacherId: s.teacher_id,
        weekday: s.weekday,
        startTime: String(s.start_time).slice(0, 5),
        room: s.room,
        active: s.active,
      }),
    ),
    settings,
  };
}
