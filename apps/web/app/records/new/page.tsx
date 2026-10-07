"use client";

import { Shell } from "@/components/shell";
import { useApp } from "@/lib/app-context";
import type { PassMonths } from "@/lib/domain";
import type { PayMethod } from "@/lib/types";
import { reasonLabel } from "@/lib/labels";
import { notifyError, notifySuccess } from "@/lib/notify";
import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function NewRecordPage() {
  const { store, user, bump } = useApp();
  const router = useRouter();
  const [studentId, setStudentId] = useState("");
  const [months, setMonths] = useState<PassMonths>(3);
  const [paidAmount, setPaidAmount] = useState(360000);
  const [paidOn, setPaidOn] = useState(store.today);
  const [payMethod, setPayMethod] = useState<PayMethod>("card");
  const [memo, setMemo] = useState("신규 등록");

  if (!user) return <Shell>{null}</Shell>;
  if (user.role !== "director") {
    return (
      <Shell>
        <p className="text-sm">{reasonLabel("forbidden")}</p>
      </Shell>
    );
  }
  const userId = user.id;

  const students = store.students;
  const selected = studentId || students[0]?.id || "";

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const result = store.createPass({
      studentId: selected,
      actorId: userId,
      months,
      paidOn,
      paidAmount,
      payMethod,
      memo,
    });
    if (!result.ok) {
      notifyError(reasonLabel(result.reason));
      return;
    }
    notifySuccess("수강권 등록");
    bump();
    router.replace("/stats");
  }

  return (
    <Shell>
      <h1 className="text-lg font-bold">새 기록 추가</h1>
      <form onSubmit={onSubmit} className="mt-4 max-w-lg space-y-3">
        <select
          className="h-12 w-full rounded-xl border border-zinc-200 px-3"
          value={selected}
          onChange={(e) => setStudentId(e.target.value)}
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          className="h-12 w-full rounded-xl border border-zinc-200 px-3"
          value={months}
          onChange={(e) => setMonths(Number(e.target.value) as PassMonths)}
        >
          {[1, 2, 3, 6, 12].map((mo) => (
            <option key={mo} value={mo}>
              {mo}개월
            </option>
          ))}
        </select>
        <input
          type="number"
          className="h-12 w-full rounded-xl border border-zinc-200 px-3"
          value={paidAmount}
          onChange={(e) => setPaidAmount(Number(e.target.value))}
        />
        <input
          type="date"
          className="h-12 w-full rounded-xl border border-zinc-200 px-3"
          value={paidOn}
          onChange={(e) => setPaidOn(e.target.value)}
        />
        <select
          className="h-12 w-full rounded-xl border border-zinc-200 px-3"
          value={payMethod}
          onChange={(e) => setPayMethod(e.target.value as PayMethod)}
        >
          <option value="card">카드</option>
          <option value="cash">현금</option>
        </select>
        <input
          className="h-12 w-full rounded-xl border border-zinc-200 px-3"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="비고"
        />
        <button type="submit" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 font-semibold text-white">
          <Save className="size-4" />
          저장
        </button>
      </form>
    </Shell>
  );
}
