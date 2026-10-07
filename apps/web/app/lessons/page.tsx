"use client";

import { Shell } from "@/components/shell";
import { useConfirm } from "@/components/confirm-provider";
import { StudentAvatar } from "@/components/student-avatar";
import { usePlusOne } from "@/components/plus-one-provider";
import { useApp } from "@/lib/app-context";
import { notifyCommand } from "@/lib/notify";
import { Plus } from "lucide-react";
import Link from "next/link";

export default function LessonsPage() {
  const { store, user, bump } = useApp();
  const askPlusOne = usePlusOne();
  const confirm = useConfirm();
  if (!user) return <Shell>{null}</Shell>;
  const actor = user;
  const todayRows = store.todayLessons(actor.id);
  const roster = store.studentsFor(actor.id).map((s) => {
    const pass = store.activePass(s.id);
    return {
      student: s,
      passId: pass?.id,
      remaining: pass ? store.remaining(pass.id) : 0,
    };
  });
  const teachers = store.teachers();

  async function plusOne(
    passId: string | undefined,
    studentName: string,
    teacherId?: string,
  ) {
    if (!passId) {
      notifyCommand({ ok: false, reason: "no_pass" }, "");
      return;
    }
    const fields = await askPlusOne({ studentName });
    if (!fields) return;
    const result = store.completeLesson(passId, actor.id, { ...fields, teacherId });
    notifyCommand(result, "정상수업 +1회");
    if (result.ok) bump();
  }

  async function updateClass(
    scheduleId: string,
    patch: { teacherId?: string; room?: string },
  ) {
    const current = store.schedules.find((schedule) => schedule.id === scheduleId);
    if (!current) return;
    const candidate = { ...current, ...patch };
    const conflicts = store.scheduleConflicts(candidate, scheduleId);
    if (conflicts.length > 0) {
      const description = conflicts
        .map((conflict) => {
          const kinds = [
            conflict.teacherConflict ? "담당교사" : "",
            conflict.roomConflict ? `레슨실 ${candidate.room}` : "",
          ].filter(Boolean).join("·");
          return `${conflict.studentName} 수업과 ${kinds} 중복입니다. 변경할까요?`;
        })
        .join("\n");
      const ok = await confirm("scheduleConflict", { description });
      if (!ok) return;
    }
    const result = store.updateSchedule(scheduleId, actor.id, patch);
    notifyCommand(result, "수업 담당 정보 변경");
    if (result.ok) bump();
  }

  return (
    <Shell>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold">수업 기록 입력</h1>
        <Link href="/students/new" className="text-sm font-medium text-violet-700">
          + 학생 등록
        </Link>
      </div>
      <p className="text-sm text-zinc-500">
        +1회 때 수업내용·비고를 넣을 수 있습니다.
      </p>

      <h2 className="mt-5 text-sm font-semibold text-zinc-600">오늘 일정</h2>
      <ul className="mt-2 flex flex-col gap-3">
        {todayRows.map((row) => (
          <li
            key={row.scheduleId}
            className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm"
          >
            <StudentAvatar name={row.studentName} photoUrl={row.photoUrl} />
            <div className="flex-1">
              <p className="font-semibold">{row.studentName}</p>
              <p className="text-sm text-zinc-500">
                {row.startTime} · {row.teacherName} · {row.room} · 잔여 {row.remaining}회
              </p>
              {actor.role === "director" ? (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <select
                    aria-label={`${row.studentName} 수업 담당교사`}
                    className="h-9 rounded-lg border border-zinc-200 px-2 text-xs"
                    value={row.teacherId}
                    onChange={(e) => void updateClass(row.scheduleId, { teacherId: e.target.value })}
                  >
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
                    ))}
                  </select>
                  <select
                    aria-label={`${row.studentName} 레슨실`}
                    className="h-9 rounded-lg border border-zinc-200 px-2 text-xs"
                    value={row.room}
                    onChange={(e) => void updateClass(row.scheduleId, { room: e.target.value })}
                  >
                    {store.settings.rooms.map((room) => (
                      <option key={room} value={room}>{room}</option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              className="inline-flex h-11 items-center gap-1 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white"
              onClick={() => void plusOne(row.passId, row.studentName, row.teacherId)}
            >
              <Plus className="size-4" />
              1회
            </button>
          </li>
        ))}
        {todayRows.length === 0 ? (
          <li className="rounded-2xl bg-white p-4 text-sm text-zinc-500 shadow-sm">
            오늘 요일이 맞는 수업 시간이 없습니다. 아래에서 학생을 고르거나{" "}
            <Link href="/students/new" className="text-violet-700">
              학생 등록
            </Link>
            때 요일을 넣으세요.
          </li>
        ) : null}
      </ul>

      <h2 className="mt-6 text-sm font-semibold text-zinc-600">담당 학생</h2>
      <ul className="mt-2 flex flex-col gap-3">
        {roster.map(({ student, passId, remaining }) => (
          <li
            key={student.id}
            className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm"
          >
            <StudentAvatar name={student.name} photoUrl={student.photoUrl} />
            <div className="flex-1">
              <p className="font-semibold">{student.name}</p>
              <p className="text-sm text-zinc-500">잔여 {remaining}회</p>
            </div>
            <button
              type="button"
              className="inline-flex h-11 items-center gap-1 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white"
              onClick={() => void plusOne(passId, student.name)}
            >
              <Plus className="size-4" />
              1회
            </button>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
