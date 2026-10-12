"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "학원 소개" },
  { href: "/consult", label: "상담 신청" },
] as const;

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const active = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-900">
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          <Link href="/" className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-violet-800 sm:text-base">
              Pianist Are Here
            </p>
            <p className="truncate text-[11px] text-zinc-500 sm:text-xs">피아노 학원</p>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium sm:px-3 sm:text-sm ${
                  active(item.href)
                    ? "bg-violet-100 text-violet-800"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/login"
              className="ml-1 rounded-lg bg-violet-700 px-2.5 py-1.5 text-xs font-semibold text-white sm:px-3 sm:text-sm"
            >
              로그인
            </Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-8 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-medium text-zinc-700">Pianist Are Here</p>
          <p>평일·토 10:00–21:00 · 문의 02-0000-0000</p>
        </div>
      </footer>
    </div>
  );
}
