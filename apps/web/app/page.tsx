import Link from "next/link";
import { PublicShell } from "@/components/public-shell";
import { Music2, Piano, Users } from "lucide-react";

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="relative overflow-hidden border-b border-zinc-200">
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_#ddd6fe_0%,_transparent_55%),linear-gradient(165deg,_#fafafa_0%,_#f5f3ff_45%,_#ede9fe_100%)]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-[0.12]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, transparent 0 18px, #4c1d95 18px 19px)",
          }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="animate-[fade-up_0.7s_ease-out] text-sm font-semibold tracking-wide text-violet-700">
            Pianist Are Here
          </p>
          <h1 className="mt-3 max-w-xl animate-[fade-up_0.7s_ease-out_0.08s_both] text-3xl font-bold leading-tight tracking-tight text-zinc-900 sm:text-5xl">
            소리로 자라는
            <br />
            피아노 학원
          </h1>
          <p className="mt-4 max-w-md animate-[fade-up_0.7s_ease-out_0.16s_both] text-base leading-7 text-zinc-600 sm:text-lg">
            기초부터 입시·취미까지. 한 명 한 명 맞춤 레슨으로 꾸준히 쌓습니다.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 animate-[fade-up_0.7s_ease-out_0.24s_both]">
            <Link
              href="/consult"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-violet-700 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800"
            >
              무료 상담 신청
            </Link>
            <a
              href="#curriculum"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-zinc-300 bg-white/70 px-5 text-sm font-medium text-zinc-700 backdrop-blur transition hover:bg-white"
            >
              커리큘럼 보기
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
        <h2 className="text-xl font-bold sm:text-2xl">왜 선택하나요</h2>
        <p className="mt-2 text-sm text-zinc-500 sm:text-base">
          연습량보다 방향. 단계마다 목표를 분명히 잡습니다.
        </p>
        <ul className="mt-8 grid gap-6 sm:grid-cols-3">
          {[
            {
              icon: Piano,
              title: "1:1 맞춤 레슨",
              body: "연령·목표·스케줄에 맞춰 진도와 숙제를 조정합니다.",
            },
            {
              icon: Music2,
              title: "기초부터 입시",
              body: "초보·취미·입시 트랙을 나누어 체계적으로 지도합니다.",
            },
            {
              icon: Users,
              title: "원장·강사 케어",
              body: "진도·출결·연습 습관을 함께 점검합니다.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-100">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-600">{item.body}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        id="curriculum"
        className="border-y border-zinc-200 bg-white scroll-mt-20"
      >
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
          <h2 className="text-xl font-bold sm:text-2xl">커리큘럼</h2>
          <p className="mt-2 text-sm text-zinc-500 sm:text-base">
            레벨별 목표와 수업 구성을 미리 확인하세요.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              {
                level: "초급",
                items: ["자세·손모양", "음표·리듬 읽기", "쉬운 소곡·동요"],
              },
              {
                level: "중급",
                items: ["스케일·아르페지오", "초급 소나타", "시창·청음 기초"],
              },
              {
                level: "고급·입시",
                items: ["레퍼토리 심화", "콩쿠르·오디션", "입시 실기 준비"],
              },
            ].map((track) => (
              <div
                key={track.level}
                className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5"
              >
                <p className="text-sm font-semibold text-violet-700">{track.level}</p>
                <ul className="mt-3 space-y-2 text-sm text-zinc-700">
                  {track.items.map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-violet-500" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
        <h2 className="text-xl font-bold sm:text-2xl">운영 안내</h2>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          {[
            ["수업 시간", "평일·토요일 10:00 – 21:00 (일요일·공휴일 휴무)"],
            ["수업 형태", "개인 레슨 30분 / 40분 / 50분"],
            ["위치", "서울시 ○○구 ○○로 00 (데모 주소)"],
            ["문의", "02-0000-0000 · hello@pianistarehere.demo"],
          ].map(([dt, dd]) => (
            <div key={dt} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-100">
              <dt className="font-semibold text-zinc-900">{dt}</dt>
              <dd className="mt-1.5 leading-6 text-zinc-600">{dd}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10 flex flex-col items-start gap-3 rounded-2xl bg-violet-700 px-6 py-8 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-lg font-bold">첫 상담은 무료입니다</p>
            <p className="mt-1 text-sm text-violet-100">
              레벨 체크 후 맞춤 수강 플랜을 안내해 드립니다.
            </p>
          </div>
          <Link
            href="/consult"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-white px-5 text-sm font-semibold text-violet-800 transition hover:bg-violet-50"
          >
            상담 신청하기
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
