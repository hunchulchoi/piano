import { addCalendarMonths, defaultTotalLessons, isoWeekday } from "@/lib/domain";
import { normalizeAcademySettings } from "@/lib/academy-settings";
import { authEmail, getSupabase } from "@/lib/supabase/client";
import { DEMO_USERS } from "@/lib/supabase/demo-users";
import { DemoStore, todayIso } from "@/lib/store/demo-store";
import type {
  AcademySettings,
  Hold,
  Lesson,
  Pass,
  PayMethod,
  Schedule,
  Student,
} from "@/lib/types";
import type { SupabaseClient } from "@supabase/supabase-js";

type ProfileRow = { id: string; role: "director" | "teacher"; name: string };
type StudentRow = {
  id: string;
  name: string;
  phone: string;
  guardian_phone: string | null;
  photo_url: string | null;
  memo: string | null;
  teacher_id: string;
  status: "active" | "archived";
};
type PassRow = {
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
};
type LessonRow = {
  id: string;
  pass_id: string;
  student_id: string;
  teacher_id: string;
  taught_at: string;
  kind: Lesson["kind"];
  status: Lesson["status"];
  content: string | null;
  note: string | null;
};
type HoldRow = {
  id: string;
  pass_id: string;
  days: number;
  start_on: string;
  end_on: string;
  created_by: string;
};
type ScheduleRow = {
  id: string;
  student_id: string;
  weekday: number;
  start_time: string;
  room: string;
  active: boolean;
};

function mapPass(row: PassRow): Pass {
  return {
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
  };
}

export async function pullStore(
  store: DemoStore,
  client: SupabaseClient,
): Promise<string | null> {
  let studentsRes = await client
    .from("students")
    .select(
      "id, name, phone, guardian_phone, photo_url, memo, teacher_id, status",
    );
  if (
    studentsRes.error &&
    /memo|column|schema cache/i.test(studentsRes.error.message)
  ) {
    studentsRes = await client
      .from("students")
      .select(
        "id, name, phone, guardian_phone, photo_url, teacher_id, status",
      );
  }

  let lessonsRes = await client
    .from("lessons")
    .select(
      "id, pass_id, student_id, teacher_id, taught_at, kind, status, content, note",
    );
  if (
    lessonsRes.error &&
    /content|note|column|schema cache/i.test(lessonsRes.error.message)
  ) {
    lessonsRes = await client
      .from("lessons")
      .select("id, pass_id, student_id, teacher_id, taught_at, kind, status");
  }

  const [
    profilesRes,
    passesRes,
    holdsRes,
    schedulesRes,
    settingsRes,
  ] = await Promise.all([
    client.from("profiles").select("id, role, name"),
    client
      .from("passes")
      .select(
        "id, student_id, teacher_id, months, total_lessons, paid_on, start_on, end_on, paid_amount, pay_method, memo, status",
      ),
    client.from("holds").select("id, pass_id, days, start_on, end_on, created_by"),
    client
      .from("schedules")
      .select("id, student_id, weekday, start_time, room, active"),
    client.from("academy_settings").select("rooms, fees, open_weekdays").eq("id", 1).maybeSingle(),
  ]);

  const firstError =
    profilesRes.error ||
    studentsRes.error ||
    passesRes.error ||
    lessonsRes.error ||
    holdsRes.error ||
    schedulesRes.error;
  if (firstError) return firstError.message;
  if (
    settingsRes.error &&
    !/does not exist|schema cache|relation/i.test(settingsRes.error.message)
  ) {
    return settingsRes.error.message;
  }

  const profiles = ((profilesRes.data ?? []) as ProfileRow[]).map((p) => ({
    ...p,
    loginId: p.name,
    password: "",
  }));
  const students = ((studentsRes.data ?? []) as StudentRow[]).map(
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
  );
  const passes = ((passesRes.data ?? []) as PassRow[]).map(mapPass);
  const lessons = ((lessonsRes.data ?? []) as LessonRow[]).map(
    (l): Lesson => ({
      id: l.id,
      passId: l.pass_id,
      studentId: l.student_id,
      teacherId: l.teacher_id,
      taughtAt: l.taught_at,
      kind: l.kind,
      status: l.status,
      content: l.content ?? "",
      note: l.note ?? "",
    }),
  );
  const holds = ((holdsRes.data ?? []) as HoldRow[]).map(
    (h): Hold => ({
      id: h.id,
      passId: h.pass_id,
      days: h.days,
      startOn: h.start_on,
      endOn: h.end_on,
      createdBy: h.created_by,
    }),
  );
  const schedules = ((schedulesRes.data ?? []) as ScheduleRow[]).map(
    (s): Schedule => ({
      id: s.id,
      studentId: s.student_id,
      weekday: s.weekday,
      startTime: String(s.start_time).slice(0, 5),
      room: s.room,
      active: s.active,
    }),
  );
  const settingsRow = settingsRes.data as
    | { rooms: string[]; fees: AcademySettings["fees"]; open_weekdays: number[] }
    | null;
  const settings = settingsRow
    ? normalizeAcademySettings({
        rooms: settingsRow.rooms,
        fees: settingsRow.fees,
        openWeekdays: settingsRow.open_weekdays,
      })
    : undefined;

  store.ingest({ profiles, students, passes, lessons, holds, schedules, settings });
  return null;
}

async function ensureDemoUsers(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const res = await fetch("/api/bootstrap", { method: "POST" });
  const body = (await res.json().catch(() => null)) as
    | { ok?: boolean; reason?: string }
    | null;
  if (!res.ok || !body?.ok) return body?.reason ?? `bootstrap ${res.status}`;
  return null;
}

export async function bootstrapAuth(
  client: SupabaseClient,
  loginId: string,
  password: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const bootErr = await ensureDemoUsers();
  const email = authEmail(loginId);
  const first = await client.auth.signInWithPassword({ email, password });
  if (!first.error) return { ok: true };

  const spec = DEMO_USERS[loginId];
  if (!spec) return { ok: false, reason: first.error.message };
  if (bootErr) return { ok: false, reason: `${first.error.message} — ${bootErr}` };
  return { ok: false, reason: first.error.message };
}

export async function seedIfEmpty(
  store: DemoStore,
  client: SupabaseClient,
  resume?: { loginId: string; password: string },
): Promise<string | null> {
  const { count, error } = await client
    .from("students")
    .select("id", { count: "exact", head: true });
  if (error) return error.message;
  if ((count ?? 0) > 0) return null;

  const { data: me } = await client.auth.getUser();
  const asDirector =
    me.user?.email === authEmail("director")
      ? true
      : (
          await client.auth.signInWithPassword({
            email: authEmail("director"),
            password: "director",
          })
        ).error == null;
  if (!asDirector) return "director login for seed failed";
  await pullStore(store, client);

  let yuna = store.teachers().find((t) => t.name === "유나");
  let minsu = store.teachers().find((t) => t.name === "민수");
  if (!yuna || !minsu) {
    const bootErr = await ensureDemoUsers();
    if (bootErr) return bootErr;
    await pullStore(store, client);
    yuna = store.teachers().find((t) => t.name === "유나");
    minsu = store.teachers().find((t) => t.name === "민수");
  }

  const director = store.profiles.find((p) => p.role === "director");
  if (!yuna || !minsu || !director) {
    return "profiles missing — 강사 유나/민수 먼저 한 번씩 로그인하거나 Auth Users에 추가";
  }

  const today = todayIso();
  const weekday = isoWeekday(today);
  const roster = [
    { name: "정인", phone: "010-1010-2020", teacherId: yuna.id, months: 3 as const, startTime: "10:00", room: "홀", extraDone: 10, payMethod: "card" as const, memo: "신규 등록" },
    { name: "김서연", phone: "010-1111-2222", teacherId: yuna.id, months: 2 as const, startTime: "14:00", room: "레슨실1", extraDone: 3, payMethod: "cash" as const, memo: "기존 수강생" },
    { name: "이도윤", phone: "010-2222-3333", teacherId: yuna.id, months: 6 as const, startTime: "15:00", room: "레슨실1", extraDone: 8, payMethod: "card" as const, memo: "신규 등록" },
    { name: "박하은", phone: "010-3333-4444", teacherId: yuna.id, months: 1 as const, startTime: "16:00", room: "레슨실2", extraDone: 1, payMethod: "cash" as const, memo: "체험 후 등록" },
    { name: "최민준", phone: "010-4444-5555", teacherId: minsu.id, months: 12 as const, startTime: "11:00", room: "홀", extraDone: 4, payMethod: "card" as const, memo: "신규 등록" },
  ];

  for (const row of roster) {
    const { data: student, error: studentError } = await client
      .from("students")
      .insert({
        name: row.name,
        phone: row.phone,
        teacher_id: row.teacherId,
      })
      .select("id")
      .single();
    if (studentError || !student) return studentError?.message ?? "student insert";
    const startOn = addCalendarMonths(today, -row.months);
    const { data: pass, error: passError } = await client.rpc("create_pass", {
      p_student_id: student.id,
      p_months: row.months,
      p_paid_on: today,
      p_paid_amount: row.months * 120000,
      p_memo: row.memo,
      p_pay_method: row.payMethod,
      p_start_on: startOn,
      p_total_lessons: defaultTotalLessons(row.months),
    });
    if (passError) return passError.message;
    const passRow = Array.isArray(pass) ? pass[0] : pass;
    const passId = (passRow as { id?: string } | null)?.id;
    if (passId) {
      const lessons = Array.from({ length: row.extraDone }, () => ({
        pass_id: passId,
        student_id: student.id,
        teacher_id: row.teacherId,
        taught_at: `${startOn}T10:00:00Z`,
        kind: "regular",
        status: "done",
      }));
      if (lessons.length) {
        const { error: lessonError } = await client.from("lessons").insert(lessons);
        if (lessonError) return lessonError.message;
      }
    }
    const { error: schError } = await client.from("schedules").insert({
      student_id: student.id,
      weekday,
      start_time: row.startTime,
      room: row.room,
      active: true,
    });
    if (schError) return schError.message;
  }

  if (resume && authEmail(resume.loginId) !== authEmail("director")) {
    await client.auth.signInWithPassword({
      email: authEmail(resume.loginId),
      password: resume.password,
    });
  }
  return null;
}

export async function persistMutation(
  client: SupabaseClient,
  name: string,
  args: unknown[],
  result?: unknown,
): Promise<string | null> {
  if (name === "completeLesson") {
    const extra = (args[2] as { content?: string; note?: string } | undefined) ?? {};
    const { error } = await client.rpc("complete_lesson", {
      p_pass_id: args[0],
      p_content: extra.content ?? "",
      p_note: extra.note ?? "",
    });
    return error?.message ?? null;
  }
  if (name === "voidLesson") {
    const { error } = await client.rpc("void_lesson", { p_lesson_id: args[0] });
    return error?.message ?? null;
  }
  if (name === "applyHold") {
    const { error } = await client.rpc("apply_hold", {
      p_pass_id: args[0],
      p_days: args[1],
    });
    return error?.message ?? null;
  }
  if (name === "releaseHold") {
    const { error } = await client.rpc("release_hold", { p_pass_id: args[0] });
    return error?.message ?? null;
  }
  if (name === "createPass") {
    const created = result as { ok: true; pass: Pass } | undefined;
    const p = created?.pass;
    if (!p) return "no pass result";
    const { error } = await client.from("passes").insert({
      id: p.id,
      student_id: p.studentId,
      teacher_id: p.teacherId,
      months: p.months,
      total_lessons: p.totalLessons,
      paid_on: p.paidOn,
      start_on: p.startOn,
      end_on: p.endOn,
      paid_amount: p.paidAmount,
      pay_method: p.payMethod,
      memo: p.memo,
      status: p.status,
    });
    return error?.message ?? null;
  }
  if (name === "addStudent") {
    const created = result as Student;
    const { error } = await client.from("students").insert({
      id: created.id,
      name: created.name,
      phone: created.phone,
      guardian_phone: created.guardianPhone,
      photo_url: created.photoUrl,
      memo: created.memo,
      teacher_id: created.teacherId,
      status: created.status,
    });
    return error?.message ?? null;
  }
  if (name === "addSchedule") {
    const created = result as Schedule;
    const { error } = await client.from("schedules").insert({
      id: created.id,
      student_id: created.studentId,
      weekday: created.weekday,
      start_time: created.startTime,
      room: created.room,
      active: created.active,
    });
    return error?.message ?? null;
  }
  if (name === "assignTeacher") {
    const studentId = args[0] as string;
    const teacherId = args[1] as string;
    const { error: studentError } = await client
      .from("students")
      .update({ teacher_id: teacherId })
      .eq("id", studentId);
    if (studentError) return studentError.message;
    const { error: passError } = await client
      .from("passes")
      .update({ teacher_id: teacherId })
      .eq("student_id", studentId)
      .in("status", ["active", "held"]);
    return passError?.message ?? null;
  }
  if (name === "removeSchedule") {
    const scheduleId = args[0] as string;
    const { error } = await client.from("schedules").delete().eq("id", scheduleId);
    return error?.message ?? null;
  }
  if (name === "updateSchedule") {
    const scheduleId = args[0] as string;
    const resultOk = result as { ok: true; schedule: Schedule };
    const { error } = await client
      .from("schedules")
      .update({
        start_time: resultOk.schedule.startTime,
        room: resultOk.schedule.room,
      })
      .eq("id", scheduleId);
    return error?.message ?? null;
  }
  if (name === "updateAcademySettings") {
    const settings = (result as { ok: true; settings: AcademySettings } | undefined)
      ?.settings;
    if (!settings) return "no settings result";
    const { error } = await client.from("academy_settings").upsert({
      id: 1,
      rooms: settings.rooms,
      fees: settings.fees,
      open_weekdays: settings.openWeekdays,
      updated_at: new Date().toISOString(),
    });
    return error?.message ?? null;
  }
  return null;
}
