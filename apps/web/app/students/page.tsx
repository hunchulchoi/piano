"use client";

import { Shell } from "@/components/shell";
import { StudentAvatar } from "@/components/student-avatar";
import { usePlusOne } from "@/components/plus-one-provider";
import { useApp } from "@/lib/app-context";
import { notifyCommand } from "@/lib/notify";
import type { Student } from "@/lib/types";
import { Plus, Search, UserPlus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type Tab = "all" | "enrolled" | "expiring" | "expired";

function studentTab(store: ReturnType<typeof useApp>["store"], student: Student, today: string): Tab {
  const pass = store.activePass(student.id);
  if (!pass || pass.endOn < today) return "expired";
  if (pass.endOn.startsWith(today.slice(0, 7))) return "expiring";
  return "enrolled";
}

export default function StudentsPage() {
  const { store, user, bump } = useApp();
  const askPlusOne = usePlusOne();
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const students = useMemo(() => {
    if (!user) return [];
    return store
      .studentsFor(user.id)
      .filter((s) => (q ? s.name.includes(q) : true))
      .filter((s) => (tab === "all" ? true : studentTab(store, s, store.today) === tab));
  }, [store, user, tab, q]);

  if (!user) return <Shell>{null}</Shell>;
  const actor = user;

  async function plusOne(student: Student) {
    const pass = store.activePass(student.id);
    if (!pass) {
      notifyCommand({ ok: false, reason: "no_pass" }, "");
      return;
    }
    const fields = await askPlusOne({ studentName: student.name });
    if (!fields) return;
    const result = store.completeLesson(pass.id, actor.id, fields);
    notifyCommand(result, "수업 +1 완료");
    if (result.ok) bump();
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "all", label: "전체" },
    { id: "enrolled", label: "재원" },
    { id: "expiring", label: "만료임박" },
    { id: "expired", label: "만료" },
  ];

  return (
    <Shell>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold">내 학생</h1>
        <Link href="/students/new" className="inline-flex items-center gap-1 text-sm font-medium text-violet-700">
          <UserPlus className="size-4" />
          학생 등록
        </Link>
      </div>
      <div className="relative mt-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
        <input
          className="h-11 w-full rounded-xl border border-zinc-200 pr-3 pl-10 text-sm"
          placeholder="이름 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-9 shrink-0 rounded-full px-3 text-sm ${
              tab === t.id ? "bg-violet-700 text-white" : "bg-zinc-100 text-zinc-600"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <ul className="mt-4 flex flex-col gap-3">
        {students.map((s) => {
          const pass = store.activePass(s.id);
          const remaining = pass ? store.remaining(pass.id) : 0;
          const total = pass?.totalLessons ?? 0;
          return (
            <li key={s.id} className="rounded-2xl border border-zinc-100 p-4">
              <div className="flex items-start gap-3">
                <Link href={`/students/${s.id}`} className="flex flex-1 items-center gap-3">
                  <StudentAvatar name={s.name} photoUrl={s.photoUrl} />
                  <span>
                    <p className="font-semibold">{s.name}</p>
                  <p className="text-sm text-zinc-500">
                    {pass
                      ? `${pass.months}개월 · ${remaining}/${total}회 · ~${pass.endOn}`
                      : "수강권 없음"}
                    </p>
                  </span>
                </Link>
                <button
                  type="button"
                  className="inline-flex h-11 min-w-16 items-center justify-center gap-1 rounded-xl bg-violet-700 px-3 text-sm font-bold text-white"
                  onClick={() => void plusOne(s)}
                >
                  <Plus className="size-4" />
                  1회
                </button>
              </div>
              {pass ? (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full bg-violet-600"
                    style={{
                      width: `${total ? Math.min(100, ((total - remaining) / total) * 100) : 0}%`,
                    }}
                  />
                </div>
              ) : null}
            </li>
          );
        })}
        {students.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-zinc-200 p-6 text-center text-sm text-zinc-500">
            학생 없음.{" "}
            <Link href="/students/new" className="text-violet-700">
              학생 등록
            </Link>
          </li>
        ) : null}
      </ul>
    </Shell>
  );
}
