"use client";

import { Shell } from "@/components/shell";
import { calendarDays, moveMonth, weekdayOf } from "@/lib/calendar";
import { useApp } from "@/lib/app-context";
import { WEEKDAYS } from "@/lib/labels";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, UserRound } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type CalendarLesson = {
  scheduleId: string;
  studentId: string;
  studentName: string;
  teacherName: string;
  startTime: string;
  room: string;
};

export default function CalendarPage() {
  const { store, user } = useApp();
  const [month, setMonth] = useState(store.today.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(store.today);

  const days = useMemo(() => calendarDays(month), [month]);
  const lessonsByWeekday = (() => {
    const result = new Map<number, CalendarLesson[]>();
    if (!user) return result;
    const visibleStudents = store.studentsFor(user.id);
    const studentById = new Map(visibleStudents.map((student) => [student.id, student]));
    const teacherById = new Map(store.teachers().map((teacher) => [teacher.id, teacher.name]));

    for (const schedule of store.schedules) {
      const student = studentById.get(schedule.studentId);
      if (!schedule.active || !student) continue;
      const rows = result.get(schedule.weekday) ?? [];
      rows.push({
        scheduleId: schedule.id,
        studentId: student.id,
        studentName: student.name,
        teacherName: teacherById.get(schedule.teacherId) ?? "담당 강사 미지정",
        startTime: schedule.startTime,
        room: schedule.room,
      });
      result.set(schedule.weekday, rows);
    }
    for (const rows of result.values()) {
      rows.sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return result;
  })();

  if (!user) return <Shell>{null}</Shell>;

  const selectedLessons = lessonsByWeekday.get(weekdayOf(selectedDate)) ?? [];
  const [selectedYear, selectedMonth, selectedDay] = selectedDate.split("-").map(Number);

  function changeMonth(delta: number) {
    const next = moveMonth(month, delta);
    setMonth(next);
    setSelectedDate(`${next}-01`);
  }

  function goToday() {
    setMonth(store.today.slice(0, 7));
    setSelectedDate(store.today);
  }

  return (
    <Shell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-bold">
            <CalendarDays className="size-5 text-violet-700" />
            수업 일정 보기
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            정기 수업을 월간 달력에서 확인하세요.
          </p>
        </div>
        <button
          type="button"
          className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-violet-700"
          onClick={goToday}
        >
          오늘
        </button>
      </div>

      <section className="mt-4 overflow-hidden rounded-2xl border border-zinc-300 bg-white shadow-sm">
        <div className="flex items-center justify-center gap-5 border-b border-zinc-300 px-4 py-4">
          <button type="button" className="rounded-lg p-2 hover:bg-zinc-100" onClick={() => changeMonth(-1)} aria-label="이전 달">
            <ChevronLeft className="size-5" />
          </button>
          <h2 className="min-w-32 text-center text-lg font-bold">
            {Number(month.slice(0, 4))}년 {Number(month.slice(5, 7))}월
          </h2>
          <button type="button" className="rounded-lg p-2 hover:bg-zinc-100" onClick={() => changeMonth(1)} aria-label="다음 달">
            <ChevronRight className="size-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 border-b border-zinc-300 bg-zinc-100 text-center text-xs font-semibold text-zinc-600">
          {WEEKDAYS.map((day, index) => (
            <div key={day} className={`border-r border-zinc-300 py-2 last:border-r-0 ${index === 0 ? "text-red-500" : index === 6 ? "text-blue-500" : ""}`}>
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {days.map((day) => {
            const lessons = lessonsByWeekday.get(weekdayOf(day.iso)) ?? [];
            const selected = selectedDate === day.iso;
            const today = store.today === day.iso;
            const past = day.iso < store.today;
            return (
              <button
                key={day.iso}
                type="button"
                onClick={() => {
                  setSelectedDate(day.iso);
                  if (!day.inMonth) setMonth(day.iso.slice(0, 7));
                }}
                className={`min-h-20 border-r border-b border-zinc-300 p-1.5 text-left align-top transition-colors [&:nth-child(7n)]:border-r-0 [&:nth-last-child(-n+7)]:border-b-0 sm:min-h-28 sm:p-2 ${
                  selected
                    ? "bg-violet-50 ring-2 ring-inset ring-violet-500"
                    : !day.inMonth
                      ? "bg-zinc-50/60 text-zinc-300 hover:bg-zinc-100"
                      : past
                        ? "bg-zinc-50 text-zinc-400 hover:bg-zinc-100"
                        : "hover:bg-zinc-50"
                }`}
              >
                <div className="flex justify-end">
                  <span className={`inline-flex size-6 items-center justify-center rounded-full text-xs sm:text-sm ${today ? "bg-violet-700 font-bold text-white" : past ? "text-zinc-400" : ""}`}>
                    {day.day}
                  </span>
                </div>
                {lessons.length ? (
                  <div className="mt-1 space-y-1">
                    {lessons.slice(0, 2).map((lesson) => (
                      <div key={lesson.scheduleId} className={`truncate rounded px-1 py-0.5 text-[10px] sm:text-xs ${past ? "bg-zinc-200 text-zinc-500" : "bg-violet-100 text-violet-800"}`}>
                        <span className="hidden sm:inline">{lesson.startTime} </span>{lesson.studentName}
                      </div>
                    ))}
                    {lessons.length > 2 ? <p className="text-[10px] text-zinc-500">+{lessons.length - 2}개</p> : null}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold">{selectedYear}년 {selectedMonth}월 {selectedDay}일 ({WEEKDAYS[weekdayOf(selectedDate)]})</h2>
          <span className="shrink-0 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700">{selectedLessons.length}건</span>
        </div>
        {selectedLessons.length ? (
          <ul className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {selectedLessons.map((lesson) => (
              <li key={lesson.scheduleId} className="rounded-xl border border-zinc-100 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/students/${lesson.studentId}`} className="font-semibold text-violet-800 hover:underline">{lesson.studentName}</Link>
                  <span className="rounded-md bg-zinc-100 px-2 py-1 text-xs font-medium">{lesson.startTime}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                  <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{lesson.startTime}</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{lesson.room}</span>
                  {user.role === "director" ? <span className="inline-flex items-center gap-1"><UserRound className="size-3.5" />{lesson.teacherName}</span> : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-xl bg-zinc-50 p-4 text-sm text-zinc-500">예정된 정기 수업이 없습니다.</p>
        )}
      </section>
    </Shell>
  );
}
