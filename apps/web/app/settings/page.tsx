"use client";

import { useConfirm } from "@/components/confirm-provider";
import { Shell } from "@/components/shell";
import { useApp } from "@/lib/app-context";
import { WEEKDAYS } from "@/lib/labels";
import { notifyCommand, notifyError, notifySuccess } from "@/lib/notify";
import type { AcademySettings } from "@/lib/types";
import { LogOut, Pencil, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const MONTH_KEYS = ["1", "2", "3", "6", "12"] as const;

export default function SettingsPage() {
  const { user, logout, updateMyName, store, bump } = useApp();
  const confirm = useConfirm();
  const router = useRouter();
  const [roomsText, setRoomsText] = useState(store.settings.rooms.join("\n"));
  const [fees, setFees] = useState(store.settings.fees);
  const [openWeekdays, setOpenWeekdays] = useState(store.settings.openWeekdays);
  const [editingProfile, setEditingProfile] = useState(false);
  const [name, setName] = useState(user?.name ?? "");

  useEffect(() => {
    setRoomsText(store.settings.rooms.join("\n"));
    setFees(store.settings.fees);
    setOpenWeekdays(store.settings.openWeekdays);
  }, [store.settings]);

  useEffect(() => {
    setName(user?.name ?? "");
  }, [user?.name]);

  if (!user) return <Shell>{null}</Shell>;
  const userId = user.id;

  async function onLogout() {
    const ok = await confirm("logout");
    if (!ok) return;
    logout();
    router.replace("/login");
  }

  function toggleWeekday(day: number) {
    setOpenWeekdays((days) =>
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b),
    );
  }

  function saveProfile() {
    if (!name.trim()) {
      notifyError("이름을 입력하세요.");
      return;
    }
    const result = updateMyName(name);
    if (!result.ok) {
      notifyError("계정 정보를 저장하지 못했습니다.");
      return;
    }
    setEditingProfile(false);
    notifySuccess("계정 정보 저장 완료");
  }

  function saveAcademy() {
    const next: AcademySettings = {
      rooms: roomsText
        .split("\n")
        .map((r) => r.trim())
        .filter(Boolean),
      fees,
      openWeekdays,
    };
    if (!next.rooms.length) {
      notifyError("레슨실을 하나 이상 입력하세요.");
      return;
    }
    if (!next.openWeekdays.length) {
      notifyError("운영 요일을 하나 이상 고르세요.");
      return;
    }
    const result = store.updateAcademySettings(next, userId);
    notifyCommand(result, "학원 설정 저장");
    if (result.ok) bump();
  }

  return (
    <Shell>
      <h1 className="text-lg font-bold">설정</h1>
      <section className="mt-4 max-w-md rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">계정 정보</h2>
          {!editingProfile ? (
            <button
              type="button"
              className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-medium text-violet-700"
              onClick={() => setEditingProfile(true)}
            >
              <Pencil className="size-4" />
              수정
            </button>
          ) : null}
        </div>
        <p className="mt-3 text-sm text-zinc-500">이름</p>
        {editingProfile ? (
          <input
            autoFocus
            className="mt-1 h-11 w-full rounded-xl border border-zinc-200 px-3 text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        ) : (
          <p className="font-semibold">{user.name}</p>
        )}
        <p className="mt-3 text-sm text-zinc-500">역할</p>
        <p className="font-semibold">{user.role === "director" ? "원장" : "피아노 강사"}</p>
        <p className="mt-3 text-sm text-zinc-500">로그인 아이디</p>
        <p className="font-semibold">{user.loginId}</p>
        {editingProfile ? (
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-zinc-200 text-sm"
              onClick={() => {
                setName(user.name);
                setEditingProfile(false);
              }}
            >
              <X className="size-4" /> 취소
            </button>
            <button
              type="button"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-700 text-sm font-semibold text-white"
              onClick={saveProfile}
            >
              <Save className="size-4" /> 저장
            </button>
          </div>
        ) : null}
        <button
          type="button"
          className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 text-sm"
          onClick={() => void onLogout()}
        >
          <LogOut className="size-4" />
          로그아웃
        </button>
      </section>

      {user.role === "director" ? (
        <section className="mt-4 max-w-lg space-y-4 rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="font-bold">학원 운영 설정</h2>
          <p className="text-xs text-zinc-500">
            레슨실·수강 요금·운영 요일. 학생 등록·수업 추가 때 이 목록을 씁니다.
          </p>

          <label className="block text-sm">
            <span className="font-medium">레슨실 (한 줄에 하나)</span>
            <textarea
              className="mt-1 h-28 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              value={roomsText}
              onChange={(e) => setRoomsText(e.target.value)}
            />
          </label>

          <div>
            <p className="text-sm font-medium">수강권 요금 (원)</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {MONTH_KEYS.map((m) => (
                <label key={m} className="text-xs text-zinc-500">
                  {m}개월
                  <input
                    type="number"
                    min={0}
                    className="mt-1 h-10 w-full rounded-xl border border-zinc-200 px-2 text-sm text-zinc-900"
                    value={fees[m]}
                    onChange={(e) =>
                      setFees((f) => ({ ...f, [m]: Number(e.target.value) }))
                    }
                  />
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium">운영 요일</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {WEEKDAYS.map((label, day) => {
                const on = openWeekdays.includes(day);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleWeekday(day)}
                    className={`h-9 min-w-10 rounded-full px-3 text-sm ${
                      on ? "bg-violet-700 text-white" : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 text-sm font-semibold text-white"
            onClick={saveAcademy}
          >
            <Save className="size-4" />
            학원 설정 저장
          </button>
        </section>
      ) : (
        <section className="mt-4 max-w-md rounded-2xl bg-white p-4 text-sm text-zinc-600 shadow-sm">
          <p className="font-semibold text-zinc-900">학원 정보</p>
          <p className="mt-2">레슨실: {store.settings.rooms.join(", ")}</p>
          <p className="mt-1">
            운영 요일:{" "}
            {store.settings.openWeekdays.map((d) => WEEKDAYS[d]).join(", ")}
          </p>
        </section>
      )}
    </Shell>
  );
}
