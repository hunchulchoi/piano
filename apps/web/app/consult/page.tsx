"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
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

const TAGS = ["무료 상담", "레벨 체크", "맞춤 플랜", "1–2일 내 연락"];

const FIELD =
  "h-12 rounded-xl border border-zinc-200 bg-white px-3.5 text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:opacity-60";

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
      <section className="relative isolate overflow-hidden border-b border-zinc-200">
        <div className="absolute inset-0">
          <Image
            src="/images/lesson-duo.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[center_35%] animate-[hero-in_1.1s_ease-out]"
            aria-hidden
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-zinc-950/80 via-zinc-950/55 to-zinc-950/25"
            aria-hidden
          />
        </div>
        <div className="relative mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="animate-[fade-up_0.7s_ease-out] text-sm font-semibold tracking-[0.18em] text-violet-200">
            CONSULT
          </p>
          <ul className="mt-4 flex flex-wrap gap-2 animate-[fade-up_0.7s_ease-out_0.06s_both]">
            {TAGS.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-zinc-100 backdrop-blur-sm sm:text-sm"
              >
                {tag}
              </li>
            ))}
          </ul>
          <h1 className="mt-5 max-w-xl animate-[fade-up_0.7s_ease-out_0.12s_both] font-[family-name:var(--font-display)] text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            무료 상담을
            <br />
            신청하세요
          </h1>
          <p className="mt-4 max-w-lg animate-[fade-up_0.7s_ease-out_0.2s_both] text-base leading-7 text-zinc-200">
            연락처와 희망 시간을 남겨 주시면 학원에서 확인 후 연락드립니다.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
        {done ? (
          <div className="animate-[fade-up_0.6s_ease-out]">
            <p className="text-sm font-semibold tracking-wide text-violet-700">신청 완료</p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-zinc-900">
              잘 받았습니다
            </h2>
            <p className="mt-4 max-w-md text-base leading-7 text-zinc-600">
              남겨 주신 번호로 영업일 기준 1–2일 내 연락드릴 예정입니다.
              급한 문의는 전화로 주세요.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                className="inline-flex h-12 items-center justify-center rounded-xl bg-violet-700 px-5 text-sm font-semibold text-white transition hover:bg-violet-600"
                onClick={() => setDone(false)}
              >
                다시 신청
              </button>
              <Link
                href="/"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-zinc-300 px-5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
              >
                학원 소개로
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="animate-[fade-up_0.6s_ease-out]">
            <p className="text-sm font-semibold tracking-wide text-violet-700">신청서</p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
              기본 정보를 남겨 주세요
            </h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-zinc-800">보호자 성함</span>
                <input
                  required
                  className={FIELD}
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
                  className={FIELD}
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
                  className={FIELD}
                  value={form.studentName}
                  onChange={(e) => set("studentName", e.target.value)}
                  disabled={submitting}
                  placeholder="이름"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-zinc-800">학생 나이</span>
                <input
                  className={FIELD}
                  value={form.studentAge}
                  onChange={(e) => set("studentAge", e.target.value)}
                  disabled={submitting}
                  placeholder="예: 9세 / 성인"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
                <span className="font-medium text-zinc-800">희망 연락 시간</span>
                <select
                  className={FIELD}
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
                  className="min-h-32 rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:opacity-60"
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
              className="mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-700 text-sm font-semibold text-white transition hover:bg-violet-600 disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:px-10"
            >
              {submitting ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              {submitting ? "접수 중…" : "상담 신청하기"}
            </button>
            <p className="mt-3 text-xs leading-5 text-zinc-400">
              데모 페이지 — 서버에 저장되지 않습니다.
            </p>
          </form>
        )}

        <aside className="space-y-10 lg:pt-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image
              src="/images/keys-close.jpg"
              alt="피아노 건반 클로즈업"
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
          </div>

          <div>
            <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-zinc-900">
              상담 시 안내
            </h3>
            <ul className="mt-5 space-y-4 text-sm leading-6 text-zinc-700 sm:text-base">
              {[
                "현재 레벨·목표에 맞는 수업 시간",
                "수강권(1·2·3·6·12개월) 안내",
                "체험 레슨 가능 여부",
              ].map((line) => (
                <li
                  key={line}
                  className="flex gap-3 border-b border-zinc-200 pb-4 last:border-0"
                >
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-violet-600" />
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-zinc-200 pt-8">
            <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-zinc-900">
              직접 문의
            </h3>
            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="font-semibold text-zinc-900">전화</dt>
                <dd className="mt-1 text-zinc-600">02-0000-0000</dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">메일</dt>
                <dd className="mt-1 text-zinc-600">hello@pianistarehere.demo</dd>
              </div>
              <div>
                <dt className="font-semibold text-zinc-900">운영</dt>
                <dd className="mt-1 text-zinc-600">평일·토 10:00–21:00</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </PublicShell>
  );
}
