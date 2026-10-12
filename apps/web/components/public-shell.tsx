"use client";

import { Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import Link from "next/link";
import { usePathname } from "next/navigation";

const display = Noto_Serif_KR({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const sans = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans-kr",
  display: "swap",
});

const NAV = [
  { href: "/", label: "학원 소개" },
  { href: "/consult", label: "상담 신청" },
] as const;

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const active = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div
      className={`${display.variable} ${sans.variable} min-h-dvh bg-zinc-50 text-zinc-900`}
      style={{ fontFamily: "var(--font-sans-kr), ui-sans-serif, system-ui, sans-serif" }}
    >
      <header
        className={`z-30 border-b backdrop-blur ${
          isHome
            ? "absolute inset-x-0 top-0 border-white/10 bg-zinc-950/35 text-white"
            : "sticky top-0 border-zinc-200/80 bg-white/90 text-zinc-900"
        }`}
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          <Link href="/" className="min-w-0">
            <p
              className={`truncate font-[family-name:var(--font-display)] text-sm font-semibold tracking-tight sm:text-base ${
                isHome ? "text-white" : "text-violet-800"
              }`}
            >
              Pianist Are Here
            </p>
            <p
              className={`truncate text-[11px] sm:text-xs ${
                isHome ? "text-zinc-300" : "text-zinc-500"
              }`}
            >
              피아노 학원
            </p>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium sm:px-3 sm:text-sm ${
                  active(item.href)
                    ? isHome
                      ? "bg-white/15 text-white"
                      : "bg-violet-100 text-violet-800"
                    : isHome
                      ? "text-zinc-200 hover:bg-white/10"
                      : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/login"
              className={`ml-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold sm:px-3 sm:text-sm ${
                isHome
                  ? "bg-white text-violet-900"
                  : "bg-violet-700 text-white"
              }`}
            >
              로그인
            </Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-8 text-sm text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-[family-name:var(--font-display)] font-medium text-zinc-700">
            Pianist Are Here
          </p>
          <p>평일·토 10:00–21:00 · 문의 02-0000-0000</p>
        </div>
      </footer>
    </div>
  );
}
