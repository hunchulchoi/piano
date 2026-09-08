import {
  defaultAcademySettings,
  feeForMonths,
  normalizeAcademySettings,
} from "@/lib/academy-settings";
import {
  addCalendarMonths,
  applyHoldDays,
  canCompleteLesson,
  daysToWeeks,
  defaultTotalLessons,
  HOLD_QUOTA_WEEKS,
  isScheduledToday,
  isoWeekday,
  remainingLessons,
  type PassMonths,
} from "@/lib/domain";
import type {
  AcademySettings,
  Hold,
  Lesson,
  Pass,
  PayMethod,
  Profile,
  Role,
  Schedule,
  Student,
} from "@/lib/types";

type ProfileInternal = Profile & { password: string };

function id(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export class DemoStore {
  today: string;
  profiles: ProfileInternal[] = [];
  students: Student[] = [];
  passes: Pass[] = [];
  lessons: Lesson[] = [];
  holds: Hold[] = [];
  schedules: Schedule[] = [];
  settings: AcademySettings = defaultAcademySettings();

  constructor(today: string) {
    this.today = today;
  }

  ingest(input: {
    profiles: Array<Profile & { password?: string }>;
    students: Student[];
    passes: Pass[];
    lessons: Lesson[];
    holds: Hold[];
    schedules: Schedule[];
    settings?: AcademySettings | null;
  }) {
    this.profiles = input.profiles.map((p) => ({
      id: p.id,
      role: p.role,
      name: p.name,
      loginId: p.loginId,
      password: p.password ?? "",
    }));
    this.students = input.students;
    this.passes = input.passes;
    this.lessons = input.lessons;
    this.holds = input.holds;
    this.schedules = input.schedules;
    if (input.settings) this.settings = normalizeAcademySettings(input.settings);
  }

  feeForMonths(months: PassMonths): number {
    return feeForMonths(this.settings, months);
  }

  updateProfileName(
    profileId: string,
    name: string,
  ): { ok: true; profile: Profile } | { ok: false; reason: "not_found" | "invalid" } {
    const profile = this.profiles.find((p) => p.id === profileId);
    const trimmed = name.trim();
    if (!profile) return { ok: false, reason: "not_found" };
    if (!trimmed) return { ok: false, reason: "invalid" };
    profile.name = trimmed;
    const { password: _pw, ...publicProfile } = profile;
    return { ok: true, profile: publicProfile };
  }

  updateAcademySettings(
    next: AcademySettings,
    actorId: string,
  ):
    | { ok: true; settings: AcademySettings }
    | { ok: false; reason: "forbidden" } {
    const actor = this.profiles.find((p) => p.id === actorId);
    if (!actor || actor.role !== "director") {
      return { ok: false, reason: "forbidden" };
    }
    this.settings = normalizeAcademySettings(next);
    return { ok: true, settings: this.settings };
  }

  addProfile(input: {
    id?: string;
    role: Role;
    name: string;
    loginId: string;
    password: string;
  }): Profile {
    const profile: ProfileInternal = {
      id: input.id ?? id("usr"),
      role: input.role,
      name: input.name,
      loginId: input.loginId,
      password: input.password,
    };
    this.profiles.push(profile);
    const { password: _pw, ...publicProfile } = profile;
    return publicProfile;
  }

  login(loginId: string, password: string): Profile | null {
    const found = this.profiles.find(
      (p) => p.loginId === loginId && p.password === password,
    );
    if (!found) return null;
    const { password: _pw, ...publicProfile } = found;
    return publicProfile;
  }

  profile(id: string): Profile | undefined {
    const found = this.profiles.find((p) => p.id === id);
    if (!found) return undefined;
    const { password: _pw, ...publicProfile } = found;
    return publicProfile;
  }

  teachers(): Profile[] {
    return this.profiles
      .filter((p) => p.role === "teacher")
      .map(({ password: _pw, ...rest }) => rest);
  }

  addStudent(input: {
    id?: string;
    name: string;
    phone: string;
    teacherId: string;
    guardianPhone?: string;
    photoUrl?: string;
    memo?: string;
  }): Student {
    const student: Student = {
      id: input.id ?? id("stu"),
      name: input.name,
      phone: input.phone,
      guardianPhone: input.guardianPhone?.trim() ?? "",
      photoUrl: input.photoUrl?.trim() ?? "",
      memo: input.memo?.trim() ?? "",
      teacherId: input.teacherId,
      status: "active",
    };
    this.students.push(student);
    return student;
  }

  assignTeacher(
    studentId: string,
    teacherId: string,
    actorId: string,
  ):
    | { ok: true; student: Student }
    | { ok: false; reason: "forbidden" | "no_student" | "no_teacher" } {
    const actor = this.profiles.find((p) => p.id === actorId);
    if (!actor || actor.role !== "director") {
      return { ok: false, reason: "forbidden" };
    }
    const student = this.students.find((s) => s.id === studentId);
    if (!student) return { ok: false, reason: "no_student" };
    const teacher = this.profiles.find(
      (p) => p.id === teacherId && p.role === "teacher",
    );
    if (!teacher) return { ok: false, reason: "no_teacher" };
    student.teacherId = teacherId;
    return { ok: true, student };
  }

  removeSchedule(
    scheduleId: string,
    actorId: string,
  ): { ok: true } | { ok: false; reason: string } {
    const schedule = this.schedules.find((s) => s.id === scheduleId);
    if (!schedule) return { ok: false, reason: "no_schedule" };
    const student = this.students.find((s) => s.id === schedule.studentId);
    if (!student) return { ok: false, reason: "no_student" };
    if (this.canActOnStudent(actorId, student) !== "ok") {
      return { ok: false, reason: "forbidden" };
    }
    this.schedules = this.schedules.filter((s) => s.id !== scheduleId);
    return { ok: true };
  }

  addSchedule(input: {
    studentId: string;
    teacherId?: string;
    weekday: number;
    startTime: string;
    room: string;
  }): Schedule {
    const schedule: Schedule = {
      id: id("sch"),
      active: true,
      ...input,
      teacherId:
        input.teacherId ??
        this.students.find((student) => student.id === input.studentId)?.teacherId ??
        "",
    };
    this.schedules.push(schedule);
    return schedule;
  }

  scheduleConflicts(
    candidate: Pick<Schedule, "weekday" | "startTime" | "room" | "teacherId">,
    excludeScheduleId?: string,
  ) {
    return this.schedules
      .filter(
        (schedule) =>
          schedule.active &&
          schedule.id !== excludeScheduleId &&
          schedule.weekday === candidate.weekday &&
          schedule.startTime === candidate.startTime &&
          (schedule.teacherId === candidate.teacherId || schedule.room === candidate.room),
      )
      .map((schedule) => ({
        schedule,
        studentName:
          this.students.find((student) => student.id === schedule.studentId)?.name ?? "학생",
        teacherConflict: schedule.teacherId === candidate.teacherId,
        roomConflict: schedule.room === candidate.room,
      }));
  }

  updateSchedule(
    scheduleId: string,
    actorId: string,
    patch: { startTime?: string; room?: string; teacherId?: string },
  ): { ok: true; schedule: Schedule } | { ok: false; reason: string } {
    const schedule = this.schedules.find((s) => s.id === scheduleId);
    if (!schedule) return { ok: false, reason: "no_schedule" };
    const student = this.students.find((s) => s.id === schedule.studentId);
    if (!student) return { ok: false, reason: "no_student" };
    if (this.canActOnStudent(actorId, student) !== "ok") {
      return { ok: false, reason: "forbidden" };
    }
    if (patch.startTime !== undefined) schedule.startTime = patch.startTime;
    if (patch.room !== undefined) schedule.room = patch.room.trim() || schedule.room;
    if (patch.teacherId !== undefined) {
      const actor = this.profiles.find((profile) => profile.id === actorId);
      if (actor?.role !== "director") {
        return { ok: false, reason: "forbidden" };
      }
      const teacher = this.profiles.find(
        (profile) => profile.id === patch.teacherId && profile.role === "teacher",
      );
      if (!teacher) return { ok: false, reason: "no_teacher" };
      schedule.teacherId = teacher.id;
    }
    return { ok: true, schedule };
  }

  createPass(input: {
    studentId: string;
    actorId: string;
    months: PassMonths;
    paidOn: string;
    paidAmount: number;
    memo?: string;
    payMethod?: PayMethod;
    startOn?: string;
    totalLessons?: number;
  }): { ok: true; pass: Pass } | { ok: false; reason: "forbidden" | "no_student" } {
    const actor = this.profiles.find((p) => p.id === input.actorId);
    const student = this.students.find((s) => s.id === input.studentId);
    if (!student) return { ok: false, reason: "no_student" };
    if (!actor || this.canActOnStudent(input.actorId, student) !== "ok") {
      return { ok: false, reason: "forbidden" };
    }
    const startOn = input.startOn ?? input.paidOn;
    const pass: Pass = {
      id: id("pas"),
      studentId: student.id,
      teacherId: student.teacherId,
      months: input.months,
      totalLessons: input.totalLessons ?? defaultTotalLessons(input.months),
      paidOn: input.paidOn,
      startOn,
      endOn: addCalendarMonths(startOn, input.months),
      paidAmount: input.paidAmount,
      payMethod: input.payMethod ?? "card",
      memo: input.memo ?? "",
      status: "active",
    };
    this.passes.push(pass);
    return { ok: true, pass };
  }

  remaining(passId: string): number {
    const pass = this.passes.find((p) => p.id === passId);
    if (!pass) return 0;
    const done = this.lessons.filter(
      (l) => l.passId === passId && l.status === "done",
    ).length;
    return remainingLessons(pass.totalLessons, done);
  }

  activePass(studentId: string): Pass | undefined {
    return this.passes.find(
      (p) =>
        p.studentId === studentId &&
        (p.status === "active" || p.status === "held"),
    );
  }

  private canActOnStudent(
    actorId: string,
    student: Student,
  ): "ok" | "forbidden" {
    const actor = this.profiles.find((p) => p.id === actorId);
    if (!actor) return "forbidden";
    if (actor.role === "director") return "ok";
    if (actor.role === "teacher" && student.teacherId === actor.id) return "ok";
    return "forbidden";
  }

  completeLesson(
    passId: string,
    actorId: string,
    input?: { content?: string; note?: string; teacherId?: string },
  ):
    | { ok: true; lesson: Lesson }
    | { ok: false; reason: string } {
    const pass = this.passes.find((p) => p.id === passId);
    if (!pass) return { ok: false, reason: "no_pass" };
    const student = this.students.find((s) => s.id === pass.studentId);
    if (!student) return { ok: false, reason: "no_student" };
    const actor = this.profiles.find((profile) => profile.id === actorId);
    const lessonTeacherId =
      actor?.role === "teacher" ? actor.id : input?.teacherId ?? student.teacherId;
    const lessonTeacher = this.profiles.find(
      (profile) => profile.id === lessonTeacherId && profile.role === "teacher",
    );
    const assignedToLesson = this.schedules.some(
      (schedule) =>
        schedule.studentId === student.id &&
        schedule.teacherId === actorId &&
        schedule.active,
    );
    if (
      !actor ||
      !lessonTeacher ||
      (actor.role !== "director" &&
        (actor.id !== lessonTeacherId ||
          (student.teacherId !== actor.id && !assignedToLesson)))
    ) {
      return { ok: false, reason: "forbidden" };
    }
    const reason = canCompleteLesson({
      remaining: this.remaining(passId),
      endOn: pass.endOn,
      today: this.today,
      passStatus: pass.status,
    });
    if (reason !== "ok") return { ok: false, reason };
    const lesson: Lesson = {
      id: id("les"),
      passId: pass.id,
      studentId: student.id,
      teacherId: lessonTeacherId,
      taughtAt: `${this.today}T10:00:00`,
      kind: "regular",
      status: "done",
      content: input?.content?.trim() ?? "",
      note: input?.note?.trim() ?? "",
    };
    this.lessons.push(lesson);
    return { ok: true, lesson };
  }

  voidLesson(
    lessonId: string,
    actorId: string,
  ): { ok: true } | { ok: false; reason: string } {
    const lesson = this.lessons.find((l) => l.id === lessonId);
    if (!lesson) return { ok: false, reason: "no_lesson" };
    const student = this.students.find((s) => s.id === lesson.studentId);
    if (!student) return { ok: false, reason: "no_student" };
    if (this.canActOnStudent(actorId, student) !== "ok") {
      return { ok: false, reason: "forbidden" };
    }
    if (lesson.status === "void") return { ok: false, reason: "already_void" };
    lesson.status = "void";
    return { ok: true };
  }

  applyHold(
    passId: string,
    days: number,
    actorId: string,
  ): { ok: true; pass: Pass } | { ok: false; reason: string } {
    if (days < 1) return { ok: false, reason: "bad_days" };
    const pass = this.passes.find((p) => p.id === passId);
    if (!pass) return { ok: false, reason: "no_pass" };
    const student = this.students.find((s) => s.id === pass.studentId);
    if (!student) return { ok: false, reason: "no_student" };
    if (this.canActOnStudent(actorId, student) !== "ok") {
      return { ok: false, reason: "forbidden" };
    }
    if (pass.status === "cancelled") return { ok: false, reason: "cancelled" };
    pass.endOn = applyHoldDays(pass.endOn, days);
    pass.status = "held";
    this.holds.push({
      id: id("hld"),
      passId: pass.id,
      days,
      startOn: this.today,
      endOn: applyHoldDays(this.today, days),
      createdBy: actorId,
    });
    return { ok: true, pass };
  }

  releaseHold(
    passId: string,
    actorId: string,
  ): { ok: true; pass: Pass } | { ok: false; reason: string } {
    const pass = this.passes.find((p) => p.id === passId);
    if (!pass) return { ok: false, reason: "no_pass" };
    const student = this.students.find((s) => s.id === pass.studentId);
    if (!student) return { ok: false, reason: "no_student" };
    if (this.canActOnStudent(actorId, student) !== "ok") {
      return { ok: false, reason: "forbidden" };
    }
    if (pass.status !== "held") return { ok: false, reason: "not_held" };
    pass.status = "active";
    return { ok: true, pass };
  }

  studentsFor(actorId: string): Student[] {
    const actor = this.profiles.find((p) => p.id === actorId);
    if (!actor) return [];
    if (actor.role === "director") return [...this.students];
    return this.students.filter((s) => s.teacherId === actorId);
  }

  todayLessons(actorId: string) {
    const weekday = isoWeekday(this.today);
    const actor = this.profiles.find((profile) => profile.id === actorId);
    return this.schedules
      .filter(
        (s) =>
          (actor?.role === "director" || s.teacherId === actorId) &&
          isScheduledToday(s, weekday),
      )
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((s) => {
        const student = this.students.find((st) => st.id === s.studentId)!;
        const pass = this.activePass(student.id);
        return {
          scheduleId: s.id,
          studentId: student.id,
          studentName: student.name,
          photoUrl: student.photoUrl,
          startTime: s.startTime,
          room: s.room,
          teacherId: s.teacherId,
          teacherName: this.profile(s.teacherId)?.name ?? "-",
          passId: pass?.id,
          remaining: pass ? this.remaining(pass.id) : 0,
        };
      });
  }

  monthPaidSum(month = this.today.slice(0, 7)): number {
    return this.passes
      .filter((p) => p.paidOn.startsWith(month))
      .reduce((sum, p) => sum + p.paidAmount, 0);
  }

  monthPaymentCount(month = this.today.slice(0, 7)): number {
    return this.passes.filter((p) => p.paidOn.startsWith(month)).length;
  }

  expiringThisMonthCount(month = this.today.slice(0, 7)): number {
    return this.passes.filter(
      (p) =>
        p.endOn.startsWith(month) &&
        (p.status === "active" || p.status === "held"),
    ).length;
  }

  teacherSummaries(month = this.today.slice(0, 7)) {
    const teachers = this.teachers();
    return teachers
      .map((t) => {
        const rows = this.passes.filter(
          (p) => p.teacherId === t.id && p.paidOn.startsWith(month),
        );
        return {
          teacherId: t.id,
          name: t.name,
          count: rows.length,
          amount: rows.reduce((sum, p) => sum + p.paidAmount, 0),
        };
      })
      .filter((row) => row.count > 0);
  }

  monthDoneLessons(actorId: string, month = this.today.slice(0, 7)): number {
    const visible = new Set(this.studentsFor(actorId).map((s) => s.id));
    return this.lessons.filter(
      (l) =>
        l.status === "done" &&
        l.taughtAt.startsWith(month) &&
        visible.has(l.studentId),
    ).length;
  }

  remainingScheduledThisMonth(actorId: string): number {
    const month = this.today.slice(0, 7);
    const [year, mon] = month.split("-").map(Number);
    const last = new Date(Date.UTC(year, mon, 0)).getUTCDate();
    const todayDay = Number(this.today.slice(8, 10));
    const visible = new Set(this.studentsFor(actorId).map((s) => s.id));
    const slots = this.schedules.filter(
      (s) => s.active && visible.has(s.studentId),
    );
    let count = 0;
    for (const slot of slots) {
      for (let day = todayDay; day <= last; day += 1) {
        const iso = `${month}-${String(day).padStart(2, "0")}`;
        if (isoWeekday(iso) === slot.weekday) count += 1;
      }
    }
    return count;
  }

  holdUsage(actorId: string) {
    const visible = new Set(this.studentsFor(actorId).map((s) => s.id));
    const usedDays = this.holds
      .filter((h) => {
        const pass = this.passes.find((p) => p.id === h.passId);
        if (!pass) return false;
        return visible.has(pass.studentId);
      })
      .reduce((sum, h) => sum + h.days, 0);
    const usedWeeks = daysToWeeks(usedDays);
    return {
      quotaWeeks: HOLD_QUOTA_WEEKS,
      usedWeeks,
      remainingWeeks: Math.max(0, HOLD_QUOTA_WEEKS - usedWeeks),
    };
  }

  lastLessonDate(studentId: string): string | undefined {
    const done = this.lessons
      .filter((l) => l.studentId === studentId && l.status === "done")
      .sort((a, b) => b.taughtAt.localeCompare(a.taughtAt));
    return done[0]?.taughtAt.slice(0, 10);
  }

  recentLessons(actorId: string, limit = 8) {
    const visible = new Set(this.studentsFor(actorId).map((s) => s.id));
    return this.lessons
      .filter((l) => visible.has(l.studentId))
      .slice()
      .sort((a, b) => b.taughtAt.localeCompare(a.taughtAt) || b.id.localeCompare(a.id))
      .slice(0, limit)
      .map((l) => ({
        ...l,
        studentName: this.students.find((s) => s.id === l.studentId)?.name ?? "",
      }));
  }

  paymentRows(month: string) {
    return this.passes
      .filter((p) => (month === "all" ? true : p.paidOn.startsWith(month)))
      .slice()
      .sort((a, b) => b.paidOn.localeCompare(a.paidOn))
      .map((p) => {
        const student = this.students.find((s) => s.id === p.studentId);
        const teacher = this.profile(p.teacherId);
        return {
          pass: p,
          studentName: student?.name ?? "",
          phone: student?.phone ?? "",
          teacherName: teacher?.name ?? "",
        };
      });
  }

  activeStudentCount(): number {
    return this.students.filter((s) => s.status === "active").length;
  }
}

export function createEmptyStore(today: string): DemoStore {
  return new DemoStore(today);
}

export function todayIso(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function createSeededStore(today = todayIso()): DemoStore {
  const store = createEmptyStore(today);
  const director = store.addProfile({
    id: "usr_director",
    role: "director",
    name: "원장",
    loginId: "director",
    password: "director",
  });
  const yuna = store.addProfile({
    id: "usr_yuna",
    role: "teacher",
    name: "유나",
    loginId: "yuna",
    password: "yuna",
  });
  const minsu = store.addProfile({
    id: "usr_minsu",
    role: "teacher",
    name: "민수",
    loginId: "minsu",
    password: "minsu",
  });

  const weekday = isoWeekday(today);
  const roster: {
    name: string;
    phone: string;
    teacherId: string;
    months: PassMonths;
    startTime: string;
    room: string;
    extraDone?: number;
    payMethod: PayMethod;
    memo: string;
    holdDays?: number;
  }[] = [
    {
      name: "정인",
      phone: "010-1010-2020",
      teacherId: yuna.id,
      months: 3,
      startTime: "10:00",
      room: "홀",
      extraDone: 10,
      payMethod: "card",
      memo: "신규 등록",
    },
    {
      name: "김서연",
      phone: "010-1111-2222",
      teacherId: yuna.id,
      months: 2,
      startTime: "14:00",
      room: "레슨실1",
      extraDone: 3,
      payMethod: "cash",
      memo: "기존 수강생",
    },
    {
      name: "이도윤",
      phone: "010-2222-3333",
      teacherId: yuna.id,
      months: 6,
      startTime: "15:00",
      room: "레슨실1",
      extraDone: 8,
      payMethod: "card",
      memo: "신규 등록",
    },
    {
      name: "박하은",
      phone: "010-3333-4444",
      teacherId: yuna.id,
      months: 1,
      startTime: "16:00",
      room: "레슨실2",
      extraDone: 1,
      payMethod: "cash",
      memo: "체험 후 등록",
      holdDays: 7,
    },
    {
      name: "최민준",
      phone: "010-4444-5555",
      teacherId: minsu.id,
      months: 12,
      startTime: "11:00",
      room: "홀",
      extraDone: 4,
      payMethod: "card",
      memo: "신규 등록",
    },
  ];

  for (const row of roster) {
    const student = store.addStudent({
      id: `stu_${row.name}`,
      name: row.name,
      phone: row.phone,
      teacherId: row.teacherId,
    });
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
    });
    if (created.ok) {
      for (let i = 0; i < (row.extraDone ?? 0); i++) {
        store.lessons.push({
          id: id("les"),
          passId: created.pass.id,
          studentId: student.id,
          teacherId: row.teacherId,
          taughtAt: `${startOn}T10:00:00`,
          kind: "regular",
          status: "done",
          content: "",
          note: "",
        });
      }
      if (row.holdDays) {
        store.applyHold(created.pass.id, row.holdDays, director.id);
        store.releaseHold(created.pass.id, director.id);
      }
    }
    store.addSchedule({
      studentId: student.id,
      weekday,
      startTime: row.startTime,
      room: row.room,
    });
  }

  return store;
}
