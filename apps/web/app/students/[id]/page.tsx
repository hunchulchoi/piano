"use client";

import { useConfirm } from "@/components/confirm-provider";
import { Shell } from "@/components/shell";
import { StudentAvatar } from "@/components/student-avatar";
import { WeekdayScheduleEditor } from "@/components/weekday-schedule-editor";
import { usePlusOne } from "@/components/plus-one-provider";
import { useApp } from "@/lib/app-context";
import { type PassMonths } from "@/lib/domain";
import type { PayMethod } from "@/lib/types";
import { notifyCommand, notifyError, notifySuccess } from "@/lib/notify";
import {
  createScheduleDraft,
  type ScheduleDraft,
  type SlotDraft,
} from "@/lib/schedule-draft";
import { Pause, Play, Undo2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

function oneSlotPerWeekday(
  rows: { id: string; weekday: number; startTime: string; room: string }[],
): { drafts: SlotDraft[]; byWeekday: Map<number, string[]> } {
  const byWeekday = new Map<number, string[]>();
  const drafts: SlotDraft[] = [];
  for (const row of [...rows].sort((a, b) => a.weekday - b.weekday)) {
    const ids = byWeekday.get(row.weekday) ?? [];
    ids.push(row.id);
    byWeekday.set(row.weekday, ids);
    if (ids.length === 1) {
      drafts.push({
        weekday: row.weekday,
        startTime: row.startTime,
        room: row.room,
      });
    }
  }
  return { drafts, byWeekday };
}

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { store, user, bump, version } = useApp();
  const router = useRouter();
  const confirm = useConfirm();
  const askPlusOne = usePlusOne();
  const [holdDays, setHoldDays] = useState(7);
  const [passForm, setPassForm] = useState({
    months: 3 as PassMonths,
    paidAmount: 360000,
    paidOn: store.today,
    payMethod: "card" as PayMethod,
    memo: "신규 등록",
  });
  const [draft, setDraft] = useState<ScheduleDraft | null>(null);

  const student = user
    ? store.studentsFor(user.id).find((s) => s.id === id)
    : undefined;
  const slots = useMemo(() => {
    if (!student) return [];
    return store.schedules
      .filter((s) => s.studentId === student.id)
      .slice()
      .sort(
        (a, b) =>
          a.weekday - b.weekday || a.startTime.localeCompare(b.startTime),
      );
  }, [store.schedules, student, version]);

  const rooms = store.settings.rooms;
  const openWeekdays = store.settings.openWeekdays;
  const defaultRoom = rooms[0] ?? "레슨실1";
  const mapped = useMemo(() => oneSlotPerWeekday(slots), [slots]);

  useEffect(() => {
    if (!student) {
      setDraft(null);
      return;
    }
    setDraft(
      createScheduleDraft({
        slots: mapped.drafts,
        templateTime: mapped.drafts[0]?.startTime ?? "16:00",
        templateRoom: mapped.drafts[0]?.room ?? defaultRoom,
      }),
    );
  }, [student?.id, version, mapped, defaultRoom, student]);

  if (!user) return <Shell>{null}</Shell>;
  if (!student) {
    return (
      <Shell>
        <p className="text-sm text-zinc-500">학생을 찾을 수 없습니다.</p>
      </Shell>
    );
  }

  const actor = user;
  const current = student;

  const teachers = store.teachers();
  const teacher = store.profile(current.teacherId);
  const pass = store.activePass(current.id);
  const remaining = pass ? store.remaining(pass.id) : 0;
  const lessons = store.lessons
    .filter((l) => l.studentId === current.id)
    .slice()
    .reverse();

  async function plusOne() {
    if (!pass) return notifyCommand({ ok: false, reason: "no_pass" }, "");
    const fields = await askPlusOne({ studentName: current.name });
    if (!fields) return;
    const result = store.completeLesson(pass.id, actor.id, fields);
    notifyCommand(result, "수업 +1 완료");
    if (result.ok) bump();
  }

  async function voidLesson(lessonId: string) {
    const ok = await confirm("void");
    if (!ok) return;
    const result = store.voidLesson(lessonId, actor.id);
    notifyCommand(result, "취소됨. 잔여 복구");
    if (result.ok) bump();
  }

  async function hold() {
    if (!pass) return notifyCommand({ ok: false, reason: "no_pass" }, "");
    const ok = await confirm("hold", {
      description: `${holdDays}일 홀딩하면 만료일이 연장되고, 홀딩 중에는 +1회가 막힙니다.`,
    });
    if (!ok) return;
    const result = store.applyHold(pass.id, holdDays, actor.id);
    notifyCommand(
      result,
      result.ok ? `홀딩 ${holdDays}일. 만료 ${result.pass.endOn}` : "",
    );
    if (result.ok) bump();
  }

  async function release() {
    if (!pass) return;
    const ok = await confirm("release");
    if (!ok) return;
    const result = store.releaseHold(pass.id, actor.id);
    notifyCommand(result, "홀딩 해제");
    if (result.ok) bump();
  }

  function createPass() {
    const result = store.createPass({
      studentId: current.id,
      actorId: actor.id,
      months: passForm.months,
      paidOn: passForm.paidOn,
      paidAmount: Number(passForm.paidAmount),
      payMethod: passForm.payMethod,
      memo: passForm.memo,
    });
    notifyCommand(result, "수강권 등록");
    if (result.ok) bump();
  }

  function onAssignTeacher(nextTeacherId: string) {
    const result = store.assignTeacher(current.id, nextTeacherId, actor.id);
    if (!result.ok) {
      notifyError(
        result.reason === "forbidden"
          ? "원장만 담당 강사를 바꿀 수 있습니다."
          : result.reason,
      );
      return;
    }
    notifySuccess("담당 강사 변경");
    bump();
  }

  async function onScheduleChange(next: ScheduleDraft) {
    const conflicts = next.slots.flatMap((slot) => {
      const currentId = mapped.byWeekday.get(slot.weekday)?.[0];
      const currentSchedule = currentId
        ? slots.find((schedule) => schedule.id === currentId)
        : undefined;
      return store.scheduleConflicts(
        {
          weekday: slot.weekday,
          startTime: slot.startTime,
          room: slot.room,
          teacherId: currentSchedule?.teacherId ?? current.teacherId,
        },
        currentId,
      );
    });
    if (conflicts.length > 0) {
      const description = conflicts
        .map((conflict) => {
          const kinds = [
            conflict.teacherConflict ? "담당교사" : "",
            conflict.roomConflict ? `레슨실 ${conflict.schedule.room}` : "",
          ].filter(Boolean).join("·");
          return `${conflict.studentName} 수업과 ${kinds} 중복입니다. 변경할까요?`;
        })
        .join("\n");
      const ok = await confirm("scheduleConflict", { description });
      if (!ok) return;
    }
    setDraft(next);
    const prevDays = new Set(mapped.byWeekday.keys());
    const nextDays = new Set(next.slots.map((s) => s.weekday));
    let changed = false;
    let structureChanged = false;

    for (const day of prevDays) {
      if (nextDays.has(day)) continue;
      for (const scheduleId of mapped.byWeekday.get(day) ?? []) {
        const result = store.removeSchedule(scheduleId, actor.id);
        if (result.ok) {
          changed = true;
          structureChanged = true;
        }
      }
    }

    for (const slot of next.slots) {
      const ids = mapped.byWeekday.get(slot.weekday) ?? [];
      if (ids.length === 0) {
        store.addSchedule({
          studentId: current.id,
          weekday: slot.weekday,
          startTime: slot.startTime,
          room: slot.room.trim() || defaultRoom,
        });
        changed = true;
        structureChanged = true;
        continue;
      }
      const primaryId = ids[0]!;
      const row = slots.find((s) => s.id === primaryId);
      if (
        row &&
        (row.startTime !== slot.startTime || row.room !== slot.room)
      ) {
        const result = store.updateSchedule(primaryId, actor.id, {
          startTime: slot.startTime,
          room: slot.room,
        });
        if (result.ok) changed = true;
      }
      for (const extraId of ids.slice(1)) {
        const result = store.removeSchedule(extraId, actor.id);
        if (result.ok) {
          changed = true;
          structureChanged = true;
        }
      }
    }

    if (structureChanged) notifySuccess("주간 수업 반영");
    if (changed) bump();
  }

  return (
    <Shell>
      <button type="button" className="text-sm text-zinc-500" onClick={() => router.back()}>
        ← 목록
      </button>
      <h1 className="mt-2 text-xl font-bold">{current.name}</h1>
      <div className="mt-3 flex items-center gap-3">
        <StudentAvatar name={current.name} photoUrl={current.photoUrl} size="lg" />
        <div className="text-sm text-zinc-500">
          <p>학생: {current.phone || "-"}</p>
          <p>보호자: {current.guardianPhone || "-"}</p>
          {current.memo ? <p className="mt-1 text-zinc-700">메모: {current.memo}</p> : null}
        </div>
      </div>

      {actor.role === "director" ? (
        <section className="mt-4 rounded-2xl border border-zinc-100 p-4">
          <h2 className="font-semibold">담당 강사</h2>
          <select
            className="mt-2 h-11 w-full rounded-xl border border-zinc-200 px-2 text-sm"
            value={current.teacherId}
            onChange={(e) => onAssignTeacher(e.target.value)}
          >
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </section>
      ) : (
        <p className="mt-2 text-sm text-zinc-500">담당: {teacher?.name ?? "-"}</p>
      )}

      <section className="mt-5 rounded-2xl border border-zinc-100 p-4">
        <h2 className="font-semibold">수강권</h2>
        {pass ? (
          <>
            <p className="mt-2 text-sm">
              {pass.months}개월 · 잔여 {remaining}/{pass.totalLessons}회
            </p>
            <p className="text-sm text-zinc-500">
              {pass.startOn} ~ {pass.endOn}
              {pass.memo ? ` · ${pass.memo}` : ""}
              {pass.status === "held" ? " · 홀딩중" : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="inline-flex h-11 items-center gap-1 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white"
                onClick={() => void plusOne()}
              >
                +1회
              </button>
              {pass.status === "held" ? (
                <button
                  type="button"
                  className="inline-flex h-11 items-center gap-1 rounded-xl border border-zinc-200 px-3 text-sm"
                  onClick={() => void release()}
                >
                  <Play className="size-4" />
                  홀딩 해제
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    className="h-11 w-20 rounded-xl border border-zinc-200 px-2 text-sm"
                    value={holdDays}
                    onChange={(e) => setHoldDays(Number(e.target.value))}
                  />
                  <button
                    type="button"
                    className="inline-flex h-11 items-center gap-1 rounded-xl border border-zinc-200 px-3 text-sm"
                    onClick={() => void hold()}
                  >
                    <Pause className="size-4" />
                    홀딩
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-zinc-500">활성 수강권 없음</p>
        )}
      </section>

      {!pass ? (
        <section className="mt-4 rounded-2xl border border-zinc-100 p-4">
          <h2 className="font-semibold">수강권 등록</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <select
              className="h-11 rounded-xl border border-zinc-200 px-2 text-sm"
              value={passForm.months}
              onChange={(e) =>
                setPassForm((f) => ({
                  ...f,
                  months: Number(e.target.value) as PassMonths,
                }))
              }
            >
              {[1, 2, 3, 6, 12].map((m) => (
                <option key={m} value={m}>
                  {m}개월
                </option>
              ))}
            </select>
            <input
              type="number"
              className="h-11 rounded-xl border border-zinc-200 px-2 text-sm"
              value={passForm.paidAmount}
              onChange={(e) =>
                setPassForm((f) => ({ ...f, paidAmount: Number(e.target.value) }))
              }
            />
            <input
              type="date"
              className="h-11 rounded-xl border border-zinc-200 px-2 text-sm"
              value={passForm.paidOn}
              onChange={(e) => setPassForm((f) => ({ ...f, paidOn: e.target.value }))}
            />
            <select
              className="h-11 rounded-xl border border-zinc-200 px-2 text-sm"
              value={passForm.payMethod}
              onChange={(e) =>
                setPassForm((f) => ({
                  ...f,
                  payMethod: e.target.value as PayMethod,
                }))
              }
            >
              <option value="card">카드</option>
              <option value="cash">현금</option>
            </select>
          </div>
          <input
            className="mt-2 h-11 w-full rounded-xl border border-zinc-200 px-3 text-sm"
            value={passForm.memo}
            onChange={(e) => setPassForm((f) => ({ ...f, memo: e.target.value }))}
            placeholder="비고"
          />
          <button
            type="button"
            className="mt-3 h-11 w-full rounded-xl bg-zinc-900 text-sm font-semibold text-white"
            onClick={createPass}
          >
            수강권 저장
          </button>
        </section>
      ) : null}

      <section className="mt-4">
        {draft ? (
          <WeekdayScheduleEditor
            value={draft}
            onChange={(next) => void onScheduleChange(next)}
            openWeekdays={openWeekdays}
            rooms={rooms.length ? rooms : [defaultRoom]}
          />
        ) : null}
      </section>

      <section className="mt-4 rounded-2xl border border-zinc-100 p-4">
        <h2 className="font-semibold">수업 기록</h2>
        <ul className="mt-2 flex flex-col gap-2">
          {lessons.map((l) => (
            <li key={l.id} className="flex items-start justify-between gap-3 text-sm">
              <div className={l.status === "void" ? "text-zinc-400 line-through" : ""}>
                <p>
                  {l.taughtAt.slice(0, 10)} · {l.status === "void" ? "취소" : "완료"}
                </p>
                {l.content ? <p className="mt-0.5 text-zinc-700">{l.content}</p> : null}
                {l.note ? <p className="text-xs text-zinc-500">비고: {l.note}</p> : null}
              </div>
              {l.status === "done" ? (
                <button
                  type="button"
                  className="inline-flex shrink-0 items-center gap-1 text-xs text-zinc-400"
                  onClick={() => void voidLesson(l.id)}
                >
                  <Undo2 className="size-3.5" />
                  취소
                </button>
              ) : null}
            </li>
          ))}
          {lessons.length === 0 ? (
            <li className="text-sm text-zinc-400">기록 없음</li>
          ) : null}
        </ul>
      </section>
    </Shell>
  );
}
