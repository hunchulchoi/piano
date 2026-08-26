"use client";

import { useApp } from "@/lib/app-context";
import { notifyError } from "@/lib/notify";
import { LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function LoginPage() {
  const { login, user, ready, remote, remoteError } = useApp();
  const router = useRouter();
  const [loginId, setLoginId] = useState("yuna");
  const [password, setPassword] = useState("yuna");

  useEffect(() => {
    if (!ready) return;
    if (user) router.replace("/today");
  }, [ready, user, router]);

  useEffect(() => {
    if (remoteError) notifyError(`Supabase: ${remoteError}`);
  }, [remoteError]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const ok = await login(loginId, password);
    if (!ok) {
      notifyError("아이디 또는 비밀번호가 올바르지 않습니다.");
      return;
    }
    router.replace("/today");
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
          placeholder="아이디"
          autoComplete="username"
        />
        <input
          className="h-12 rounded-xl border border-zinc-200 px-3"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="비밀번호"
          autoComplete="current-password"
        />
        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 font-semibold text-white"
        >
          <LogIn className="size-4" />
          로그인
        </button>
        <button
          type="button"
          className="h-12 rounded-xl border border-zinc-200 text-sm font-medium"
          onClick={() => {
            void login("yuna", "yuna").then((ok) => {
              if (!ok) notifyError("아이디 또는 비밀번호가 올바르지 않습니다.");
              else router.replace("/today");
            });
          }}
        >
          강사로 시작
        </button>
        <button
          type="button"
          className="h-12 rounded-xl border border-zinc-200 text-sm font-medium"
          onClick={() => {
            void login("director", "director").then((ok) => {
              if (!ok) notifyError("아이디 또는 비밀번호가 올바르지 않습니다.");
              else router.replace("/today");
            });
          }}
        >
          원장으로 시작
        </button>
      </form>
      <p className="mt-6 text-xs leading-5 text-zinc-500">
        {remote ? "Supabase 계정 (첫 로그인 시 자동 생성)" : "데모 계정"}
        <br />
        강사 유나 — yuna / yuna
        <br />
        원장 — director / director
      </p>
    </div>
  );
}
