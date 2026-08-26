"use client";

import { useConfirm } from "@/components/confirm-provider";
import { Shell } from "@/components/shell";
import { StudentAvatar } from "@/components/student-avatar";
import { useApp } from "@/lib/app-context";
import { notifyCommand } from "@/lib/notify";
import { Undo2 } from "lucide-react";

export default function RecentPage() {
  const { store, user, bump } = useApp();
  const confirm = useConfirm();
  if (!user) return <Shell>{null}</Shell>;
  const actor = user;
  const rows = store.recentLessons(actor.id, 40);

  async function voidLesson(id: string) {
    const ok = await confirm("void");
    if (!ok) return;
    const result = store.voidLesson(id, actor.id);
    notifyCommand(result, "취소됨. 잔여 복구");
    if (result.ok) bump();
  }

  return (
    <Shell>
      <h1 className="text-lg font-bold">최근 입력 내역</h1>
      <ul className="mt-4 divide-y divide-zinc-100 rounded-2xl bg-white shadow-sm">
        {rows.map((l) => (
          <li key={l.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
            <div className="flex min-w-0 items-start gap-3">
              <StudentAvatar name={l.studentName} size="sm" />
              <div className="min-w-0">
                <p className="font-medium">{l.studentName}</p>
                <p className="text-xs text-zinc-500">{l.taughtAt.replace("T", " ")}</p>
                {l.content ? (
                  <p className="mt-1 truncate text-zinc-700">{l.content}</p>
                ) : null}
                {l.note ? (
                  <p className="truncate text-xs text-zinc-500">비고: {l.note}</p>
                ) : null}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className={l.status === "void" ? "text-zinc-400" : "text-violet-700"}>
                {l.status === "void" ? "취소됨" : "정상수업 +1회"}
              </span>
              {l.status === "done" ? (
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-xs text-zinc-500"
                  onClick={() => void voidLesson(l.id)}
                >
                  <Undo2 className="size-3.5" />
                  취소
                </button>
              ) : null}
            </div>
          </li>
        ))}
        {rows.length === 0 ? (
          <li className="px-4 py-8 text-center text-zinc-500">기록 없음</li>
        ) : null}
      </ul>
    </Shell>
  );
}
