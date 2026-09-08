import { describe, expect, test } from "vitest";
import { createEmptyStore } from "./demo-store";

const TODAY = "2026-08-26"; // Wednesday, weekday 3

function setup() {
  const store = createEmptyStore(TODAY);
  const director = store.addProfile({
    role: "director",
    name: "원장",
    loginId: "director",
    password: "director",
  });
  const yuna = store.addProfile({
    role: "teacher",
    name: "유나",
    loginId: "yuna",
    password: "yuna",
  });
  const other = store.addProfile({
    role: "teacher",
    name: "민수",
    loginId: "minsu",
    password: "minsu",
  });
  const student = store.addStudent({
    name: "김서연",
    phone: "010-1111-2222",
    teacherId: yuna.id,
  });
  const pass = store.createPass({
    studentId: student.id,
    actorId: director.id,
    months: 3,
    paidOn: "2026-05-26",
    paidAmount: 360000,
  });
  store.addSchedule({
    studentId: student.id,
    weekday: 3,
    startTime: "10:00",
    room: "홀",
  });
  return { store, director, yuna, other, student, pass };
}

describe("DemoStore", () => {
  test("login succeeds with seed credentials", () => {
    const { store } = setup();
    expect(store.login("yuna", "yuna")?.name).toBe("유나");
    expect(store.login("yuna", "wrong")).toBeNull();
  });

  test("createPass sets total lessons and endOn", () => {
    const { pass } = setup();
    expect(pass.ok).toBe(true);
    if (!pass.ok) return;
    expect(pass.pass.totalLessons).toBe(12);
    expect(pass.pass.startOn).toBe("2026-05-26");
    expect(pass.pass.endOn).toBe("2026-08-26");
    expect(pass.pass.paidAmount).toBe(360000);
  });

  test("completeLesson stores content and note", () => {
    const { store, yuna, pass } = setup();
    expect(pass.ok).toBe(true);
    if (!pass.ok) return;
    const result = store.completeLesson(pass.pass.id, yuna.id, {
      content: "하농 31번",
      note: "손 자세 교정",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lesson.content).toBe("하농 31번");
    expect(result.lesson.note).toBe("손 자세 교정");
  });

  test("completeLesson drops remaining by 1", () => {
    const { store, yuna, pass } = setup();
    if (!pass.ok) throw new Error("pass");
    const result = store.completeLesson(pass.pass.id, yuna.id);
    expect(result.ok).toBe(true);
    expect(store.remaining(pass.pass.id)).toBe(11);
  });

  test("voidLesson restores remaining", () => {
    const { store, yuna, pass } = setup();
    if (!pass.ok) throw new Error("pass");
    const done = store.completeLesson(pass.pass.id, yuna.id);
    if (!done.ok) throw new Error("complete");
    const voided = store.voidLesson(done.lesson.id, yuna.id);
    expect(voided.ok).toBe(true);
    expect(store.remaining(pass.pass.id)).toBe(12);
  });

  test("completeLesson rejects held pass", () => {
    const { store, director, yuna, pass } = setup();
    if (!pass.ok) throw new Error("pass");
    store.applyHold(pass.pass.id, 7, director.id);
    const result = store.completeLesson(pass.pass.id, yuna.id);
    expect(result).toEqual({ ok: false, reason: "held" });
  });

  test("applyHold extends endOn", () => {
    const { store, director, pass } = setup();
    if (!pass.ok) throw new Error("pass");
    const held = store.applyHold(pass.pass.id, 7, director.id);
    expect(held.ok).toBe(true);
    if (!held.ok) return;
    expect(held.pass.endOn).toBe("2026-09-02");
    expect(held.pass.status).toBe("held");
  });

  test("teacher cannot complete another teacher student", () => {
    const { store, other, pass } = setup();
    if (!pass.ok) throw new Error("pass");
    const result = store.completeLesson(pass.pass.id, other.id);
    expect(result).toEqual({ ok: false, reason: "forbidden" });
  });

  test("substitute teacher completes a lesson assigned on the schedule", () => {
    const { store, yuna, other, student, pass } = setup();
    if (!pass.ok) throw new Error("pass");
    store.addSchedule({
      studentId: student.id,
      teacherId: other.id,
      weekday: 4,
      startTime: "14:00",
      room: "레슨실2",
    });
    const result = store.completeLesson(pass.pass.id, other.id);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("lesson");
    expect(result.lesson.teacherId).toBe(other.id);
    expect(store.profile(student.teacherId)?.id).toBe(yuna.id);
  });

  test("teacher studentsFor only own", () => {
    const { store, yuna, other, director, student } = setup();
    store.addStudent({
      name: "박민준",
      phone: "010-0000-0000",
      teacherId: other.id,
    });
    expect(store.studentsFor(yuna.id).map((s) => s.id)).toEqual([student.id]);
    expect(store.studentsFor(director.id)).toHaveLength(2);
  });

  test("createPass stores pay method", () => {
    const { store, director, student } = setup();
    const created = store.createPass({
      studentId: student.id,
      actorId: director.id,
      months: 1,
      paidOn: "2026-08-01",
      paidAmount: 120000,
      payMethod: "cash",
      memo: "기존 수강생",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.pass.payMethod).toBe("cash");
    expect(created.pass.memo).toBe("기존 수강생");
  });

  test("teacherSummaries groups month payments", () => {
    const { store } = setup();
    const rows = store.teacherSummaries("2026-05");
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe("유나");
    expect(rows[0].count).toBe(1);
    expect(rows[0].amount).toBe(360000);
  });

  test("monthDoneLessons counts done in month", () => {
    const { store, yuna, pass } = setup();
    if (!pass.ok) throw new Error("pass");
    store.completeLesson(pass.pass.id, yuna.id);
    expect(store.monthDoneLessons(yuna.id, "2026-08")).toBe(1);
  });

  test("holdUsage converts hold days to weeks against 3-week quota", () => {
    const { store, director, yuna, pass } = setup();
    if (!pass.ok) throw new Error("pass");
    store.applyHold(pass.pass.id, 7, director.id);
    expect(store.holdUsage(yuna.id)).toEqual({
      quotaWeeks: 3,
      usedWeeks: 1,
      remainingWeeks: 2,
    });
  });

  test("todayLessons lists only weekday match for teacher", () => {
    const { store, yuna, student } = setup();
    store.addSchedule({
      studentId: student.id,
      weekday: 1,
      startTime: "14:00",
      room: "레슨실1",
    });
    const today = store.todayLessons(yuna.id);
    expect(today).toHaveLength(1);
    expect(today[0].startTime).toBe("10:00");
    expect(today[0].room).toBe("홀");
  });

  test("teacher can createPass for own student", () => {
    const { store, yuna } = setup();
    const mine = store.addStudent({
      name: "새학생",
      phone: "010-0000-0000",
      teacherId: yuna.id,
    });
    const created = store.createPass({
      studentId: mine.id,
      actorId: yuna.id,
      months: 1,
      paidOn: TODAY,
      paidAmount: 120000,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const done = store.completeLesson(created.pass.id, yuna.id);
    expect(done.ok).toBe(true);
  });

  test("teacher cannot createPass for other teacher student", () => {
    const { store, yuna, other } = setup();
    const theirs = store.addStudent({
      name: "민수학생",
      phone: "010-9",
      teacherId: other.id,
    });
    const created = store.createPass({
      studentId: theirs.id,
      actorId: yuna.id,
      months: 1,
      paidOn: TODAY,
      paidAmount: 120000,
    });
    expect(created.ok).toBe(false);
  });

  test("director changes the primary teacher without rewriting an existing pass", () => {
    const { store, director, yuna, other, student, pass } = setup();
    if (!pass.ok) throw new Error("pass");
    const moved = store.assignTeacher(student.id, other.id, director.id);
    expect(moved.ok).toBe(true);
    expect(store.students.find((s) => s.id === student.id)?.teacherId).toBe(other.id);
    expect(store.passes.find((p) => p.id === pass.pass.id)?.teacherId).toBe(yuna.id);
    expect(store.studentsFor(yuna.id).some((s) => s.id === student.id)).toBe(false);
    expect(store.studentsFor(other.id).some((s) => s.id === student.id)).toBe(true);
  });

  test("teacher cannot assignTeacher", () => {
    const { store, yuna, other, student } = setup();
    const moved = store.assignTeacher(student.id, other.id, yuna.id);
    expect(moved.ok).toBe(false);
  });

  test("addSchedule allows multiple slots same weekday", () => {
    const { store, student } = setup();
    store.addSchedule({
      studentId: student.id,
      weekday: 3,
      startTime: "15:00",
      room: "레슨실2",
    });
    const sameDay = store.schedules.filter(
      (s) => s.studentId === student.id && s.weekday === 3,
    );
    expect(sameDay).toHaveLength(2);
    expect(sameDay.map((s) => s.startTime).sort()).toEqual(["10:00", "15:00"]);
  });

  test("updateSchedule changes time and room", () => {
    const { store, yuna, student } = setup();
    const sch = store.schedules.find((s) => s.studentId === student.id)!;
    const updated = store.updateSchedule(sch.id, yuna.id, {
      startTime: "11:30",
      room: "홀",
    });
    expect(updated.ok).toBe(true);
    expect(store.schedules.find((s) => s.id === sch.id)?.startTime).toBe("11:30");
    expect(store.schedules.find((s) => s.id === sch.id)?.room).toBe("홀");
  });

  test("only director changes a scheduled lesson teacher", () => {
    const { store, director, yuna, other, student } = setup();
    const schedule = store.schedules.find((row) => row.studentId === student.id)!;
    expect(store.updateSchedule(schedule.id, yuna.id, { teacherId: other.id }).ok).toBe(false);
    expect(store.updateSchedule(schedule.id, director.id, { teacherId: other.id }).ok).toBe(true);
    expect(schedule.teacherId).toBe(other.id);
    expect(student.teacherId).toBe(yuna.id);
  });

  test("detects teacher and room conflicts at the same weekday and time", () => {
    const { store, yuna, other, student } = setup();
    const existing = store.schedules.find((row) => row.studentId === student.id)!;
    const otherStudent = store.addStudent({
      name: "중복 학생",
      phone: "010-0000-0000",
      teacherId: other.id,
    });
    const conflicts = store.scheduleConflicts({
      weekday: existing.weekday,
      startTime: existing.startTime,
      room: existing.room,
      teacherId: yuna.id,
    });
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]).toMatchObject({
      studentName: student.name,
      teacherConflict: true,
      roomConflict: true,
    });
    expect(store.students).toContain(otherStudent);
  });

  test("director updates academy settings", () => {
    const { store, director, yuna } = setup();
    const forbidden = store.updateAcademySettings(
      { rooms: ["A"], fees: store.settings.fees, openWeekdays: [1, 3] },
      yuna.id,
    );
    expect(forbidden.ok).toBe(false);
    const ok = store.updateAcademySettings(
      {
        rooms: ["홀A", "홀B"],
        fees: { ...store.settings.fees, "1": 150000 },
        openWeekdays: [2, 4],
      },
      director.id,
    );
    expect(ok.ok).toBe(true);
    expect(store.settings.rooms).toEqual(["홀A", "홀B"]);
    expect(store.feeForMonths(1)).toBe(150000);
    expect(store.settings.openWeekdays).toEqual([2, 4]);
  });

  test("user updates their profile name", () => {
    const { store, yuna } = setup();
    const updated = store.updateProfileName(yuna.id, "  김유나  ");
    expect(updated.ok).toBe(true);
    expect(store.profile(yuna.id)?.name).toBe("김유나");
    expect(store.updateProfileName(yuna.id, "  ").ok).toBe(false);
  });

  test("addStudent stores photo and guardian phone", () => {
    const { store, yuna } = setup();
    const student = store.addStudent({
      name: "사진학생",
      phone: "010-1111-1111",
      teacherId: yuna.id,
      photoUrl: "data:image/png;base64,abc",
      guardianPhone: "010-9999-8888",
      memo: "알레르기 주의",
    });
    expect(student.photoUrl).toBe("data:image/png;base64,abc");
    expect(student.guardianPhone).toBe("010-9999-8888");
    expect(student.memo).toBe("알레르기 주의");
    expect(store.students.find((s) => s.id === student.id)?.guardianPhone).toBe(
      "010-9999-8888",
    );
  });
});
