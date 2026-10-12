"use client";

import { useApp } from "@/lib/app-context";
import { notifyError } from "@/lib/notify";
import { LoaderCircle, LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function LoginPage() {
  const { login, user, ready, remote, remoteError } = useApp();
  const router = useRouter();
  const [loginId, setLoginId] = useState("yuna");
  const [password, setPassword] = useState("yuna");
  const [loggingInAs, setLoggingInAs] = useState<
    "credentials" | "teacher" | "director" | null
  >(null);
  const isLoggingIn = loggingInAs !== null;

  useEffect(() => {
    if (!ready) return;
    if (user) router.replace("/today");
  }, [ready, user, router]);

  useEffect(() => {
    if (remoteError) notifyError(`DB: ${remoteError}`);
  }, [remoteError]);

  async function attemptLogin(
    nextLoginId: string,
    nextPassword: string,
    source: "credentials" | "teacher" | "director",
  ) {
    if (isLoggingIn) return;
    setLoggingInAs(source);
    try {
      const ok = await login(nextLoginId, nextPassword);
      if (!ok) {
        notifyError("아이디 또는 비밀번호가 올바르지 않습니다.");
        setLoggingInAs(null);
        return;
      }
      router.replace("/today");
    } catch {
      notifyError("로그인 중 오류가 발생했습니다. 다시 시도하세요.");
      setLoggingInAs(null);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void attemptLogin(loginId, password, "credentials");
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <p className="text-sm font-medium text-violet-700">수강 관리</p>
      <h1 className="mt-1 text-2xl font-bold">Pianist Are Here</h1>
      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3">
        <input
          className="h-12 rounded-xl border border-zinc-200 px-3"
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
          disabled={isLoggingIn}
          placeholder="아이디"
          autoComplete="username"
        />
        <input
          className="h-12 rounded-xl border border-zinc-200 px-3"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={isLoggingIn}
          placeholder="비밀번호"
          autoComplete="current-password"
        />
        <button
          type="submit"
          disabled={isLoggingIn}
          aria-busy={loggingInAs === "credentials"}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 font-semibold text-white disabled:cursor-wait disabled:opacity-70"
        >
          {loggingInAs === "credentials" ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <LogIn className="size-4" />
          )}
          {loggingInAs === "credentials" ? "로그인 중…" : "로그인"}
        </button>
        <button
          type="button"
          disabled={isLoggingIn}
          aria-busy={loggingInAs === "teacher"}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-zinc-200 text-sm font-medium disabled:cursor-wait disabled:opacity-60"
          onClick={() => void attemptLogin("yuna", "yuna", "teacher")}
        >
          {loggingInAs === "teacher" ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {loggingInAs === "teacher" ? "로그인 중…" : "강사로 시작"}
        </button>
        <button
          type="button"
          disabled={isLoggingIn}
          aria-busy={loggingInAs === "director"}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-zinc-200 text-sm font-medium disabled:cursor-wait disabled:opacity-60"
          onClick={() => void attemptLogin("director", "director", "director")}
        >
          {loggingInAs === "director" ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {loggingInAs === "director" ? "로그인 중…" : "원장으로 시작"}
        </button>
        <span className="sr-only" aria-live="polite">
          {isLoggingIn ? "로그인 처리 중입니다." : ""}
        </span>
      </form>
      <p className="mt-6 text-xs leading-5 text-zinc-500">
        {remote ? "DB 계정 (첫 로그인 시 자동 생성)" : "데모 계정"}
        <br />
        강사 유나 — yuna / yuna
        <br />
        원장 — director / director
      </p>
      <p className="mt-4 flex gap-3 text-xs text-violet-700">
        <Link href="/" className="underline-offset-2 hover:underline">
          학원 소개
        </Link>
        <Link href="/consult" className="underline-offset-2 hover:underline">
          상담 신청
        </Link>
      </p>
    </div>
  );
}
