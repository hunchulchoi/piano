"use client";

import { Shell } from "@/components/shell";
import { StudentAvatar } from "@/components/student-avatar";
import { WeekdayScheduleEditor } from "@/components/weekday-schedule-editor";
import { useApp } from "@/lib/app-context";
import { type PassMonths } from "@/lib/domain";
import { notifyError, notifySuccess } from "@/lib/notify";
import { readImageAsDataUrl } from "@/lib/photo";
import { createScheduleDraft, type ScheduleDraft } from "@/lib/schedule-draft";
import type { PayMethod } from "@/lib/types";
import { Camera, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function NewStudentPage() {
  const { store, user, bump } = useApp();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [studentMemo, setStudentMemo] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const rooms = store.settings.rooms;
  const openWeekdays = store.settings.openWeekdays;
  const defaultRoom = rooms[0] ?? "레슨실1";
  const [draft, setDraft] = useState<ScheduleDraft>(() =>
    createScheduleDraft({ templateTime: "16:00", templateRoom: defaultRoom }),
  );
  const [months, setMonths] = useState<PassMonths>(3);
  const [paidAmount, setPaidAmount] = useState(() => store.feeForMonths(3));
  const [paidOn, setPaidOn] = useState(store.today);
  const [payMethod, setPayMethod] = useState<PayMethod>("card");
  const [passMemo, setPassMemo] = useState("신규 등록");

  if (!user) return <Shell>{null}</Shell>;
  const userId = user.id;

  const teachers = store.teachers();
  const selected =
    user.role === "director" ? teacherId || teachers[0]?.id || "" : user.id;

  async function onPickPhoto(file: File | null) {
    if (!file) return;
    setPhotoBusy(true);
    try {
      const result = await readImageAsDataUrl(file, {
        maxSide: 512,
        maxBytes: 180_000,
      });
      if (!result.ok) {
        notifyError(result.reason);
        return;
      }
      setPhotoUrl(result.dataUrl);
      notifySuccess("사진 리사이즈 완료");
    } finally {
      setPhotoBusy(false);
    }
  }

  function onMonthsChange(next: PassMonths) {
    setMonths(next);
    setPaidAmount(store.feeForMonths(next));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !selected) {
      notifyError("이름과 담당 강사를 입력하세요.");
      return;
    }
    if (draft.slots.length === 0) {
      notifyError("수업 요일을 하나 이상 고르세요.");
      return;
    }
    const student = store.addStudent({
      name: name.trim(),
      phone: phone.trim(),
      guardianPhone: guardianPhone.trim(),
      photoUrl,
      memo: studentMemo.trim(),
      teacherId: selected,
    });
    for (const slot of draft.slots) {
      store.addSchedule({
        studentId: student.id,
        weekday: slot.weekday,
        startTime: slot.startTime,
        room: slot.room.trim() || defaultRoom,
      });
    }
    const pass = store.createPass({
      studentId: student.id,
      actorId: userId,
      months,
      paidOn,
      paidAmount: Number(paidAmount),
      payMethod,
      memo: passMemo,
    });
    if (!pass.ok) {
      notifyError("학생·수업은 저장됨. 수강권 등록 실패.");
      bump();
      router.replace(`/students/${student.id}`);
      return;
    }
    notifySuccess(`학생·수강권·수업 ${draft.slots.length}개 저장`);
    bump();
    router.replace(`/students/${student.id}`);
  }

  return (
    <Shell>
      <h1 className="text-lg font-bold">학생 등록</h1>
      <p className="mt-1 text-sm text-zinc-500">
        사진·보호자·메모, 담당 강사, 요일별 수업, 수강권을 한 번에 넣습니다.
      </p>
      <form onSubmit={onSubmit} className="mt-4 flex max-w-lg flex-col gap-3">
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-100 p-3">
          <StudentAvatar name={name || "?"} photoUrl={photoUrl} size="lg" />
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-violet-700">
            <Camera className="size-4" />
            {photoBusy ? "리사이즈 중…" : photoUrl ? "사진 변경" : "사진 추가"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={photoBusy}
              onChange={(e) => void onPickPhoto(e.target.files?.[0] ?? null)}
            />
          </label>
          {photoUrl ? (
            <button
              type="button"
              className="text-sm text-zinc-500"
              onClick={() => setPhotoUrl("")}
            >
              제거
            </button>
          ) : null}
        </div>

        <input
          className="h-12 rounded-xl border border-zinc-200 px-3"
          placeholder="이름"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="h-12 rounded-xl border border-zinc-200 px-3"
          placeholder="학생 연락처"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <input
          className="h-12 rounded-xl border border-zinc-200 px-3"
          placeholder="보호자 연락처"
          value={guardianPhone}
          onChange={(e) => setGuardianPhone(e.target.value)}
        />
        <textarea
          className="min-h-20 rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          placeholder="학생 메모 (알레르기, 주의사항 등)"
          value={studentMemo}
          onChange={(e) => setStudentMemo(e.target.value)}
        />

        {user.role === "director" ? (
          <label className="text-sm text-zinc-600">
            담당 강사
            <select
              className="mt-1 h-12 w-full rounded-xl border border-zinc-200 px-3"
              value={selected}
              onChange={(e) => setTeacherId(e.target.value)}
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="text-sm text-zinc-500">담당 강사: {user.name}</p>
        )}

        <WeekdayScheduleEditor
          value={draft}
          onChange={setDraft}
          openWeekdays={openWeekdays}
          rooms={rooms}
        />

        <div className="grid grid-cols-2 gap-2">
          <select
            className="h-12 rounded-xl border border-zinc-200 px-2 text-sm"
            value={months}
            onChange={(e) => onMonthsChange(Number(e.target.value) as PassMonths)}
          >
            {[1, 2, 3, 6, 12].map((m) => (
              <option key={m} value={m}>
                {m}개월 수강권
              </option>
            ))}
          </select>
          <input
            type="number"
            className="h-12 rounded-xl border border-zinc-200 px-2 text-sm"
            value={paidAmount}
            onChange={(e) => setPaidAmount(Number(e.target.value))}
          />
          <input
            type="date"
            className="h-12 rounded-xl border border-zinc-200 px-2 text-sm"
            value={paidOn}
            onChange={(e) => setPaidOn(e.target.value)}
          />
          <select
            className="h-12 rounded-xl border border-zinc-200 px-2 text-sm"
            value={payMethod}
            onChange={(e) => setPayMethod(e.target.value as PayMethod)}
          >
            <option value="card">카드</option>
            <option value="cash">현금</option>
          </select>
        </div>
        <input
          className="h-12 rounded-xl border border-zinc-200 px-3"
          value={passMemo}
          onChange={(e) => setPassMemo(e.target.value)}
          placeholder="수강권 비고"
        />
        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 font-semibold text-white"
        >
          <UserPlus className="size-4" />
          저장
        </button>
      </form>
    </Shell>
  );
}
