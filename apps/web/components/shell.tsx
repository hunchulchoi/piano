"use client";

import { useConfirm } from "@/components/confirm-provider";
import { useApp } from "@/lib/app-context";
import { formatKoreanDate, NOTICES } from "@/lib/labels";
import {
  Bell,
  CalendarDays,
  CircleUser,
  History,
  Info,
  LayoutDashboard,
  LogOut,
  Megaphone,
  NotebookPen,
  Settings,
  Ticket,
  UserPen,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/today", label: "오늘의 수업", icon: LayoutDashboard },
  { href: "/calendar", label: "수업 일정 보기", icon: CalendarDays },
  { href: "/students", label: "내 학생 관리", icon: Users },
  { href: "/lessons", label: "수업 기록 입력", icon: NotebookPen },
  { href: "/recent", label: "최근 입력 내역", icon: History },
  { href: "/notices", label: "공지사항", icon: Megaphone },
  { href: "/settings", label: "설정", icon: Settings },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const { user, logout, store, ready } = useApp();
  const confirm = useConfirm();
  const router = useRouter();
  const pathname = usePathname();
  const [bellOpen, setBellOpen] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
  }, [ready, user, router]);

  async function onLogout() {
    const ok = await confirm("logout");
    if (!ok) return;
    logout();
    router.replace("/login");
  }

  if (!ready || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-zinc-500">
        로그인 확인 중…
      </div>
    );
  }

  const nav =
    user.role === "director"
      ? [
          ...NAV.slice(0, 5),
          { href: "/stats", label: "결제 기록", icon: Ticket },
          ...NAV.slice(5),
        ]
      : [...NAV];

  const roleLabel = user.role === "director" ? "원장" : "피아노 강사";
  const active = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-dvh bg-zinc-100">
      <aside className="hidden w-60 shrink-0 flex-col bg-slate-900 text-white lg:flex">
        <div className="px-5 py-6">
          <p className="text-base font-bold">Pianist Are Here</p>
          <p className="mt-1 text-xs text-slate-400">수강 관리 시스템</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm ${
                  active(item.href)
                    ? "bg-violet-600 font-semibold text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon className="size-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-violet-600">
              <CircleUser className="size-5 text-white" />
            </span>
            <div>
              <p className="font-semibold">
                {user.role === "director" ? `${user.name} 원장` : `${user.name} 선생님`}
              </p>
              <p className="text-xs text-slate-400">{roleLabel}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-3 text-xs text-violet-300">
            <Link href="/settings" className="inline-flex items-center gap-1">
              <UserPen className="size-3.5" />
              내 정보 수정
            </Link>
            <button type="button" className="inline-flex items-center gap-1" onClick={() => void onLogout()}>
              <LogOut className="size-3.5" />
              로그아웃
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 lg:px-8">
          <div>
            <p className="text-base font-semibold">
              {user.role === "director"
                ? `${user.name} 원장님, 오늘도 좋은 하루 보내세요! 👋`
                : `${user.name} 선생님, 오늘도 좋은 하루 보내세요! 👋`}
            </p>
            <p className="text-sm text-zinc-500">{formatKoreanDate(store.today)}</p>
          </div>
          <div className="relative flex items-center gap-2">
            <button
              type="button"
              className="relative rounded-full border border-zinc-200 p-2 text-sm"
              onClick={() => setBellOpen((v) => !v)}
              aria-label="알림"
            >
              <Bell className="size-4" />
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {NOTICES.length}
              </span>
            </button>
            {bellOpen ? (
              <div className="absolute right-0 top-12 z-20 w-72 rounded-xl border border-zinc-200 bg-white p-3 shadow-lg">
                {NOTICES.map((n) => (
                  <Link
                    key={n.id}
                    href="/notices"
                    className="block border-b border-zinc-100 py-2 text-sm last:border-0"
                    onClick={() => setBellOpen(false)}
                  >
                    {n.title}
                  </Link>
                ))}
              </div>
            ) : null}
            <Link
              href="/help"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-2 text-sm"
            >
              <Info className="size-4" />
              도움말
            </Link>
            <button
              type="button"
              className="text-sm text-zinc-500 lg:hidden"
              onClick={() => void onLogout()}
              aria-label="로그아웃"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-5 lg:px-8">{children}</main>

        <nav className="sticky bottom-0 grid grid-cols-5 border-t border-zinc-200 bg-white lg:hidden">
          {(user.role === "director"
            ? [
                { href: "/today", label: "오늘", icon: LayoutDashboard },
                { href: "/calendar", label: "일정", icon: CalendarDays },
                { href: "/students", label: "학생", icon: Users },
                { href: "/stats", label: "결제", icon: Ticket },
                { href: "/recent", label: "기록", icon: History },
              ]
            : [
                { href: "/today", label: "오늘", icon: LayoutDashboard },
                { href: "/calendar", label: "일정", icon: CalendarDays },
                { href: "/students", label: "학생", icon: Users },
                { href: "/lessons", label: "입력", icon: NotebookPen },
                { href: "/recent", label: "기록", icon: History },
              ]
          ).map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-xs ${
                  active(item.href) ? "font-semibold text-violet-700" : "text-zinc-500"
                }`}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
