"use client";

import { Shell } from "@/components/shell";
import { useApp } from "@/lib/app-context";
import {
  expiryDotClass,
  expiryTextClass,
  formatWon,
  monthChipClass,
  payMethodChipClass,
  reasonLabel,
  WEEKDAYS,
} from "@/lib/labels";
import { isoWeekday } from "@/lib/domain";
import { CalendarDays, ChevronDown, Lightbulb, Plus, Receipt, Search, Ticket, User, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function StatsPage() {
  const { store, user } = useApp();
  const [month, setMonth] = useState(store.today.slice(0, 7));
  const [teacherId, setTeacherId] = useState("all");
  const [q, setQ] = useState("");

  const [y, m] = month.split("-");
  const monthLabel = `${y}년 ${Number(m)}월`;
  const rows = useMemo(() => {
    return store
      .paymentRows(month)
      .filter((r) => (teacherId === "all" ? true : r.pass.teacherId === teacherId))
      .filter((r) => (q ? r.studentName.includes(q) : true));
  }, [store, month, teacherId, q]);

  const summaries = store.teacherSummaries(month);

  if (!user) return <Shell>{null}</Shell>;
  if (user.role !== "director") {
    return (
      <Shell>
        <p className="text-sm">{reasonLabel("forbidden")}</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">수강권 결제 및 수강 관리 기록</h1>
          <p className="text-sm text-zinc-500">선생님별 · 월별 수강권 결제 내역 및 만료일 관리</p>
        </div>
        <label className="relative inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm">
          <CalendarDays className="size-4 text-zinc-500" />
          <input
            type="month"
            className="bg-transparent outline-none"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
          <ChevronDown className="size-4 text-zinc-400" />
        </label>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[160px_1fr_220px]">
        <div className="rounded-2xl bg-violet-100 p-4 text-sm font-semibold text-violet-900">
          <Users className="mb-2 size-5" />
          전체 현황
          <p className="mt-1 text-xs font-normal">{monthLabel}</p>
        </div>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "총 결제 건수", value: `${store.monthPaymentCount(month)} 건`, icon: Ticket, iconClass: "bg-violet-100 text-violet-700" },
            { label: "총 수강생 수", value: `${store.activeStudentCount()} 명`, icon: User, iconClass: "bg-sky-100 text-sky-700" },
            { label: "총 매출", value: formatWon(store.monthPaidSum(month)), icon: Receipt, iconClass: "bg-emerald-100 text-emerald-700" },
            { label: "이번달 만료 예정", value: `${store.expiringThisMonthCount(month)} 건`, icon: CalendarDays, iconClass: "bg-orange-100 text-orange-600" },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <li key={c.label} className="rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between">
                  <p className="text-xs text-zinc-500">{c.label}</p>
                  <span className={`flex size-8 items-center justify-center rounded-lg ${c.iconClass}`}>
                    <Icon className="size-4" />
                  </span>
                </div>
                <p className="mt-1 text-lg font-bold">{c.value}</p>
              </li>
            );
          })}
        </ul>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold">선생님별 요약 ({monthLabel})</p>
          <ul className="mt-2 space-y-1 text-sm">
            {summaries.map((s) => (
              <li key={s.teacherId} className="flex justify-between">
                <span>{s.name}</span>
                <span className="text-zinc-500">
                  {s.count}건 · {formatWon(s.amount)}
                </span>
              </li>
            ))}
            {summaries.length === 0 ? (
              <li className="text-zinc-400">해당 월 없음</li>
            ) : null}
          </ul>
        </div>
      </div>

      <section className="mt-5 rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-bold">수강권 결제 내역</h2>
          <select
            className="h-9 rounded-lg border border-zinc-200 px-2 text-sm"
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
          >
            <option value="all">선생님 전체</option>
            {store.teachers().map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
            <input
              className="h-9 rounded-lg border border-zinc-200 py-0 pr-2 pl-8 text-sm"
              placeholder="수강생 이름 검색"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Link
            href="/records/new"
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-violet-700 px-3 text-sm font-semibold text-white"
          >
            <Plus className="size-4" />
            새 기록 추가
          </Link>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead>
              <tr className="bg-violet-50 text-xs text-zinc-600">
                <th className="px-2 py-2">No.</th>
                <th>결제일</th>
                <th>선생님</th>
                <th>수강생 이름</th>
                <th>연락처</th>
                <th>수강권 기간</th>
                <th>결제 금액</th>
                <th>수강권 만료일</th>
                <th>결제 방법</th>
                <th>비고</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.pass.id} className="border-t border-zinc-100">
                  <td className="px-2 py-2 text-zinc-400">{i + 1}</td>
                  <td>{r.pass.paidOn}</td>
                  <td>
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-800">
                      {r.teacherName}
                    </span>
                  </td>
                  <td>
                    <Link href={`/students/${r.pass.studentId}`} className="font-medium">
                      {r.studentName}
                    </Link>
                  </td>
                  <td>{r.phone}</td>
                  <td>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${monthChipClass(r.pass.months)}`}
                    >
                      {r.pass.months}개월
                    </span>
                  </td>
                  <td>{formatWon(r.pass.paidAmount)}</td>
                  <td className={expiryTextClass(r.pass.endOn, store.today)}>
                    <span
                      className={`mr-1 inline-block h-2 w-2 rounded-full ${expiryDotClass(r.pass.endOn, store.today)}`}
                    />
                    {r.pass.endOn}({WEEKDAYS[isoWeekday(r.pass.endOn)]})
                  </td>
                  <td>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${payMethodChipClass(r.pass.payMethod)}`}
                    >
                      {r.pass.payMethod === "card" ? "카드" : "현금"}
                    </span>
                  </td>
                  <td className="text-zinc-500">{r.pass.memo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <section className="rounded-xl bg-white p-4 text-sm shadow-sm">
          <h3 className="font-semibold">수강권 기간 색상 안내</h3>
          <div className="mt-2 flex flex-wrap gap-1">
            {[1, 2, 3, 6, 12].map((mo) => (
              <span
                key={mo}
                className={`rounded-full px-2 py-0.5 text-xs ${monthChipClass(mo)}`}
              >
                {mo}개월
              </span>
            ))}
          </div>
        </section>
        <section className="rounded-xl bg-white p-4 text-sm shadow-sm">
          <h3 className="inline-flex items-center gap-1.5 font-semibold">
            <Lightbulb className="size-4 text-amber-500" />
            참고 사항
          </h3>
          <ul className="mt-2 list-disc pl-4 text-zinc-600">
            <li>오늘 이전 만료일은 만료로 표시합니다.</li>
            <li>이번달 만료 예정은 해당 월의 만료일을 포함합니다.</li>
          </ul>
        </section>
        <section className="rounded-xl bg-white p-4 text-sm shadow-sm">
          <h3 className="font-semibold">만료일 상태 표시</h3>
          <ul className="mt-2 space-y-1 text-zinc-600">
            <li>
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-red-500" />
              만료
            </li>
            <li>
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange-400" />
              이번 달 만료
            </li>
            <li>
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-sky-500" />
              정상
            </li>
          </ul>
        </section>
      </div>
    </Shell>
  );
}
