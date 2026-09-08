import { addCalendarMonths, defaultTotalLessons, isoWeekday } from "@/lib/domain";
import { DEMO_USERS } from "@/lib/db/demo-users";
import type { PullPayload } from "@/lib/db/pull";
import { DemoStore, todayIso } from "@/lib/store/demo-store";
import type { Profile } from "@/lib/types";

async function readJson<T>(res: Response): Promise<T | null> {
  return (await res.json().catch(() => null)) as T | null;
}

export async function pullStore(store: DemoStore): Promise<string | null> {
  const res = await fetch("/api/store/pull", { method: "POST" });
  const body = await readJson<{
    ok?: boolean;
    reason?: string;
    data?: PullPayload;
  }>(res);
  if (res.status === 401) return "unauthorized";
  if (!res.ok || !body?.ok || !body.data) {
    return body?.reason ?? `pull ${res.status}`;
  }
  store.ingest(body.data);
  return null;
}

export async function persistMutation(
  name: string,
  args: unknown[],
  result?: unknown,
): Promise<string | null> {
  const res = await fetch("/api/store/mutate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, args, result }),
  });
  const body = await readJson<{ ok?: boolean; reason?: string }>(res);
  if (res.status === 401) return "unauthorized";
  if (!res.ok || !body?.ok) return body?.reason ?? `mutate ${res.status}`;
  return null;
}

async function ensureDemoUsers(): Promise<string | null> {
  const res = await fetch("/api/bootstrap", { method: "POST" });
  const body = await readJson<{ ok?: boolean; reason?: string }>(res);
  if (!res.ok || !body?.ok) return body?.reason ?? `bootstrap ${res.status}`;
  return null;
}

export async function fetchMe(): Promise<Profile | null> {
  const res = await fetch("/api/auth/me");
  if (!res.ok) return null;
  const body = await readJson<{
    ok?: boolean;
    profile?: Profile;
  }>(res);
  return body?.ok && body.profile ? body.profile : null;
}

export async function logoutRemote(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
}

export async function loginRemote(
  loginId: string,
  password: string,
): Promise<{ ok: true; profile: Profile } | { ok: false; reason: string }> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ loginId, password }),
  });
  const body = await readJson<{
    ok?: boolean;
    reason?: string;
    profile?: Profile;
  }>(res);
  if (!res.ok || !body?.ok || !body.profile) {
    return { ok: false, reason: body?.reason ?? `login ${res.status}` };
  }
  return { ok: true, profile: body.profile };
}

export async function bootstrapAuth(
  loginId: string,
  password: string,
): Promise<{ ok: true; profile: Profile } | { ok: false; reason: string }> {
  const bootErr = await ensureDemoUsers();
  const first = await loginRemote(loginId, password);
  if (first.ok) return first;
  if (!DEMO_USERS[loginId]) return first;
  if (bootErr) {
    return { ok: false, reason: `${first.reason} — ${bootErr}` };
  }
  return first;
}

export async function seedIfEmpty(
  store: DemoStore,
  resume?: { loginId: string; password: string },
): Promise<string | null> {
  if (store.students.length > 0) return null;

  const directorLogin = await loginRemote("director", "director");
  if (!directorLogin.ok) return `director login for seed failed: ${directorLogin.reason}`;

  const pullErr = await pullStore(store);
  if (pullErr) return pullErr;
  if (store.students.length > 0) {
    if (resume) await loginRemote(resume.loginId, resume.password);
    return null;
  }

  let yuna = store.teachers().find((t) => t.name === "유나");
  let minsu = store.teachers().find((t) => t.name === "민수");
  if (!yuna || !minsu) {
    const bootErr = await ensureDemoUsers();
    if (bootErr) return bootErr;
    const again = await pullStore(store);
    if (again) return again;
    yuna = store.teachers().find((t) => t.name === "유나");
    minsu = store.teachers().find((t) => t.name === "민수");
  }
  const director = store.profiles.find((p) => p.role === "director");
  if (!yuna || !minsu || !director) {
    return "profiles missing — bootstrap demo users first";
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
    const student = store.addStudent({
      name: row.name,
      phone: row.phone,
      teacherId: row.teacherId,
    });
    const errStudent = await persistMutation("addStudent", [], student);
    if (errStudent) return errStudent;

    const startOn = addCalendarMonths(today, -row.months);
    const created = store.createPass({
      studentId: student.id,
      actorId: director.id,
      months: row.months,
      paidOn: today,
      startOn,
      paidAmount: row.months * 120000,
      memo: row.memo,
      payMethod: row.payMethod,
      totalLessons: defaultTotalLessons(row.months),
    });
    if (!created.ok) return created.reason;
    const errPass = await persistMutation("createPass", [], created);
    if (errPass) return errPass;

    for (let i = 0; i < row.extraDone; i++) {
      const lesson = store.completeLesson(created.pass.id, director.id, {
        teacherId: row.teacherId,
      });
      if (!lesson.ok) return lesson.reason;
      const errLesson = await persistMutation(
        "completeLesson",
        [created.pass.id, director.id, { teacherId: row.teacherId }],
        lesson,
      );
      if (errLesson) return errLesson;
    }

    const schedule = store.addSchedule({
      studentId: student.id,
      weekday,
      startTime: row.startTime,
      room: row.room,
      teacherId: row.teacherId,
    });
    const errSch = await persistMutation("addSchedule", [], schedule);
    if (errSch) return errSch;
  }

  if (resume) {
    const back = await loginRemote(resume.loginId, resume.password);
    if (!back.ok) return back.reason;
  }
  return null;
}
