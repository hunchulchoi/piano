"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { PublicShell } from "@/components/public-shell";
import { notifySuccess } from "@/lib/notify";
import { LoaderCircle, Send } from "lucide-react";

type FormState = {
  parentName: string;
  phone: string;
  studentName: string;
  studentAge: string;
  preferredTime: string;
  message: string;
};

const EMPTY: FormState = {
  parentName: "",
  phone: "",
  studentName: "",
  studentAge: "",
  preferredTime: "평일 오후",
  message: "",
};

export default function ConsultPage() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 450));
    setSubmitting(false);
    setDone(true);
    setForm(EMPTY);
    notifySuccess("상담 신청이 접수되었습니다. 곧 연락드리겠습니다.");
  }

  return (
    <PublicShell>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-sm font-semibold text-violet-700">상담 신청</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          무료 상담을 신청하세요
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-6 text-zinc-600 sm:text-base">
          연락처와 희망 시간을 남겨 주시면 학원에서 확인 후 연락드립니다.
          (데모: 서버 저장 없음)
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_0.9fr]">
          {done ? (
            <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-100 sm:p-8">
              <p className="text-lg font-bold text-zinc-900">신청 완료</p>
              <p className="mt-2 text-sm leading-6 text-zinc-600">
                남겨 주신 번호로 영업일 기준 1–2일 내 연락드릴 예정입니다.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-violet-700 px-4 text-sm font-semibold text-white"
                  onClick={() => setDone(false)}
                >
                  다시 신청
                </button>
                <Link
                  href="/"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-200 px-4 text-sm font-medium text-zinc-700"
                >
                  학원 소개로
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={onSubmit}
              className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-100 sm:p-8"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-medium text-zinc-800">보호자 성함</span>
                  <input
                    required
                    className="h-11 rounded-xl border border-zinc-200 px-3"
                    value={form.parentName}
                    onChange={(e) => set("parentName", e.target.value)}
                    disabled={submitting}
                    placeholder="홍길동"
                    autoComplete="name"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-medium text-zinc-800">연락처</span>
                  <input
                    required
                    type="tel"
                    className="h-11 rounded-xl border border-zinc-200 px-3"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    disabled={submitting}
                    placeholder="010-0000-0000"
                    autoComplete="tel"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-medium text-zinc-800">학생 이름</span>
                  <input
                    required
                    className="h-11 rounded-xl border border-zinc-200 px-3"
                    value={form.studentName}
                    onChange={(e) => set("studentName", e.target.value)}
                    disabled={submitting}
                    placeholder="이름"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-medium text-zinc-800">학생 나이</span>
                  <input
                    className="h-11 rounded-xl border border-zinc-200 px-3"
                    value={form.studentAge}
                    onChange={(e) => set("studentAge", e.target.value)}
                    disabled={submitting}
                    placeholder="예: 9세 / 성인"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
                  <span className="font-medium text-zinc-800">희망 연락 시간</span>
                  <select
                    className="h-11 rounded-xl border border-zinc-200 px-3"
                    value={form.preferredTime}
                    onChange={(e) => set("preferredTime", e.target.value)}
                    disabled={submitting}
                  >
                    <option>평일 오전</option>
                    <option>평일 오후</option>
                    <option>평일 저녁</option>
                    <option>토요일</option>
                    <option>상관없음</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
                  <span className="font-medium text-zinc-800">문의 내용</span>
                  <textarea
                    className="min-h-28 rounded-xl border border-zinc-200 px-3 py-2.5"
                    value={form.message}
                    onChange={(e) => set("message", e.target.value)}
                    disabled={submitting}
                    placeholder="목표(취미/입시), 가능 요일, 궁금한 점 등"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:px-8"
              >
                {submitting ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                {submitting ? "접수 중…" : "상담 신청하기"}
              </button>
            </form>
          )}

          <aside className="space-y-4">
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5 text-sm leading-6 text-zinc-700">
              <p className="font-semibold text-zinc-900">상담 시 안내 내용</p>
              <ul className="mt-3 space-y-2">
                <li>· 현재 레벨·목표에 맞는 수업 시간</li>
                <li>· 수강권(1·2·3·6·12개월) 안내</li>
                <li>· 체험 레슨 가능 여부</li>
              </ul>
            </div>
            <div className="rounded-2xl bg-white p-5 text-sm shadow-sm ring-1 ring-zinc-100">
              <p className="font-semibold">직접 문의</p>
              <p className="mt-2 text-zinc-600">전화 02-0000-0000</p>
              <p className="text-zinc-600">메일 hello@pianistarehere.demo</p>
              <p className="mt-3 text-zinc-500">운영 평일·토 10:00–21:00</p>
            </div>
          </aside>
        </div>
      </div>
    </PublicShell>
  );
}
