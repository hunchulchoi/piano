"use client";

import { Shell } from "@/components/shell";
import { StudentAvatar } from "@/components/student-avatar";
import { usePlusOne } from "@/components/plus-one-provider";
import { useApp } from "@/lib/app-context";
import {
  formatShortDate,
  monthChipClass,
} from "@/lib/labels";
import { notifyCommand } from "@/lib/notify";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleCheck,
  Clock,
  Search,
  User,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type Tab = "all" | "enrolled" | "expiring" | "expired";

export default function TodayPage() {
  const { store, user, bump } = useApp();
  const askPlusOne = usePlusOne();
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);

  const todayRows = user ? store.todayLessons(user.id) : [];
  const hold = user
    ? store.holdUsage(user.id)
    : { quotaWeeks: 3, usedWeeks: 0, remainingWeeks: 3 };
  const students = user ? store.studentsFor(user.id) : [];
  const month = store.today.slice(0, 7);
  const [, m] = month.split("-");

  const table = useMemo(() => {
    return students
      .map((s) => {
        const pass = store.activePass(s.id);
        const remaining = pass ? store.remaining(pass.id) : 0;
        const last = store.lastLessonDate(s.id);
        let bucket: Tab = "expired";
        if (pass && pass.endOn >= store.today) {
          bucket = pass.endOn.startsWith(month) ? "expiring" : "enrolled";
        }
        return { s, pass, remaining, last, bucket };
      })
      .filter((row) => (q ? row.s.name.includes(q) : true))
      .filter((row) => (tab === "all" ? true : row.bucket === tab));
  }, [students, store, q, tab, month]);

  if (!user) return <Shell>{null}</Shell>;

  const visible = showAll ? table : table.slice(0, 4);
  const enrolled = students.filter((s) => {
    const p = store.activePass(s.id);
    return p && p.endOn >= store.today && !p.endOn.startsWith(month);
  }).length;
  const expiring = students.filter((s) => {
    const p = store.activePass(s.id);
    return p && p.endOn.startsWith(month);
  }).length;
  const expired = students.length - enrolled - expiring;

  async function plusOne(passId: string | undefined, studentName?: string) {
    if (!passId) {
      notifyCommand({ ok: false, reason: "no_pass" }, "");
      return;
    }
    if (!user) return;
    const fields = await askPlusOne({ studentName });
    if (!fields) return;
    const result = store.completeLesson(passId, user.id, fields);
    notifyCommand(result, "정상수업 +1회");
    if (result.ok) bump();
  }

  const cards = [
    {
      label: "오늘 수업",
      value: `${todayRows.length}건`,
      sub: "예정된 수업",
      icon: CalendarDays,
      iconClass: "bg-violet-100 text-violet-700",
    },
    {
      label: "담당 학생",
      value: `${students.length}명`,
      sub: "전체 학생 수",
      icon: User,
      iconClass: "bg-sky-100 text-sky-700",
    },
    {
      label: "이번 달 인정 회차",
      value: `${store.monthDoneLessons(user.id)}회`,
      sub: `${Number(m)}월 1일 ~ ${Number(m)}월 말`,
      icon: CircleCheck,
      iconClass: "bg-emerald-100 text-emerald-700",
    },
    {
      label: "이번 달 남은 수업",
      value: `${store.remainingScheduledThisMonth(user.id)}회`,
      sub: "예정된 수업 기준",
      icon: Clock,
      iconClass: "bg-amber-100 text-amber-700",
    },
  ];

  return (
    <Shell>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <li key={c.label} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <p className="text-xs text-zinc-500">{c.label}</p>
                <span className={`flex size-8 items-center justify-center rounded-lg ${c.iconClass}`}>
                  <Icon className="size-4" />
                </span>
              </div>
              <p className="mt-1 text-2xl font-bold">{c.value}</p>
              <p className="mt-1 text-xs text-zinc-400">{c.sub}</p>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_300px]">
        <section className="min-w-0 rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">내 학생 현황</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
              <input
                className="h-9 w-44 rounded-lg border border-zinc-200 py-0 pr-2 pl-8 text-sm"
                placeholder="학생 이름 검색"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                ["all", `전체 (${students.length})`],
                ["enrolled", `수강 중 (${enrolled})`],
                ["expiring", `만료 예정 (${expiring})`],
                ["expired", `만료 (${expired})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`h-8 rounded-full px-3 text-xs ${
                  tab === id ? "bg-violet-700 text-white" : "bg-zinc-100 text-zinc-600"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs text-zinc-500">
                <tr>
                  <th className="py-2 font-medium">학생명</th>
                  <th className="font-medium">수강권/기간</th>
                  <th className="font-medium">진행/총 회차</th>
                  <th className="font-medium">잔여</th>
                  <th className="font-medium">최근 수업일</th>
                  <th className="font-medium">작업</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(({ s, pass, remaining, last }) => {
                  const total = pass?.totalLessons ?? 0;
                  const done = total - remaining;
                  return (
                    <tr key={s.id} className="border-t border-zinc-100">
                      <td className="py-3">
                        <Link href={`/students/${s.id}`} className="inline-flex items-center gap-2 font-semibold">
                          <StudentAvatar name={s.name} photoUrl={s.photoUrl} size="sm" />
                          {s.name}
                        </Link>
                      </td>
                      <td>
                        {pass ? (
                          <span className="flex items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs ${monthChipClass(pass.months)}`}
                            >
                              {pass.months}개월
                            </span>
                            <span className="text-xs text-zinc-500">
                              ({total}회) ~ {formatShortDate(pass.endOn)}
                            </span>
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td>
                        <p>
                          {done} / {total}회
                        </p>
                        <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className="h-full bg-violet-600"
                            style={{
                              width: `${total ? Math.min(100, (done / total) * 100) : 0}%`,
                            }}
                          />
                        </div>
                      </td>
                      <td className={remaining <= 2 ? "font-bold text-red-600" : ""}>
                        {remaining}회
                      </td>
                      <td className="text-zinc-500">
                        {last ? formatShortDate(last) : "-"}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="h-9 rounded-lg bg-violet-700 px-3 text-xs font-bold text-white"
                          onClick={() => void plusOne(pass?.id, s.name)}
                        >
                          + 1회
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {table.length > 4 ? (
            <button
              type="button"
              className="mt-3 inline-flex w-full items-center justify-center gap-1 text-sm text-violet-700"
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? "접기" : "더 많은 학생 보기"}
              {showAll ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </button>
          ) : null}
        </section>

        <div className="flex flex-col gap-4">
          <section className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">오늘의 수업 일정</h2>
              <Link href="/lessons" className="inline-flex items-center gap-0.5 text-xs text-violet-700">
                전체 일정 보기
                <ChevronRight className="size-3.5" />
              </Link>
            </div>
            <ul className="mt-3 flex flex-col gap-3">
              {todayRows.map((row) => (
                <li key={row.scheduleId} className="flex gap-3 text-sm">
                  <span className="w-12 font-semibold text-violet-700">
                    {row.startTime}
                  </span>
                  <div>
                    <p className="font-medium">{row.studentName}</p>
                    <p className="text-xs text-zinc-500">{row.room}</p>
                  </div>
                </li>
              ))}
              {todayRows.length === 0 ? (
                <li className="text-sm text-zinc-500">오늘 일정 없음</li>
              ) : null}
            </ul>
          </section>

          <section className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">최근 입력 내역</h2>
              <Link href="/recent" className="inline-flex items-center gap-0.5 text-xs text-violet-700">
                전체 보기
                <ChevronRight className="size-3.5" />
              </Link>
            </div>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {store.recentLessons(user.id, 4).map((l) => (
                <li key={l.id} className="flex justify-between gap-2">
                  <span className="min-w-0">
                    <span className="font-medium">{l.studentName}</span>
                    <span className="ml-1 text-xs text-zinc-400">
                      {l.taughtAt.slice(0, 10)}
                    </span>
                    {l.content ? (
                      <span className="mt-0.5 block truncate text-xs text-zinc-500">
                        {l.content}
                      </span>
                    ) : null}
                  </span>
                  <span className={l.status === "void" ? "text-zinc-400" : "text-violet-700"}>
                    {l.status === "void" ? "취소" : "정상수업 +1회"}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="font-bold">이번 달 홀딩 사용 현황</h2>
            <p className="mt-2 text-sm text-zinc-600">
              총 사용 가능 {hold.quotaWeeks}주 · 사용 {hold.usedWeeks}주 · 남은 {hold.remainingWeeks}주
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100">
              <div
                className="h-full bg-violet-600"
                style={{
                  width: `${(hold.usedWeeks / hold.quotaWeeks) * 100}%`,
                }}
              />
            </div>
          </section>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <section className="rounded-2xl bg-violet-50 p-4 text-sm text-zinc-700">
          <h3 className="font-semibold">안내사항</h3>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li>+1회를 누르면 잔여 회차가 바로 차감됩니다.</li>
            <li>잘못 입력하면 최근 입력 내역에서 취소하세요. 잔여가 복구됩니다.</li>
            <li>홀딩 중에는 +1회가 막힙니다. 해제 후 입력하세요.</li>
          </ul>
          <Link href="/help" className="mt-2 inline-block text-violet-700">
            자세히 보기
          </Link>
        </section>
        <section className="rounded-2xl bg-zinc-50 p-4 text-sm text-zinc-700">
          <h3 className="font-semibold">수업 입력 방법</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-4">
            <li>내 학생 현황 또는 오늘 일정에서 학생을 찾습니다.</li>
            <li>+1회를 누릅니다.</li>
            <li>잔여와 최근 입력 내역이 갱신됐는지 확인합니다.</li>
          </ol>
        </section>
      </div>
    </Shell>
  );
}
