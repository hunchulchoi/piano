import Image from "next/image";
import Link from "next/link";
import { PublicShell } from "@/components/public-shell";

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="relative isolate min-h-[min(92dvh,880px)] overflow-hidden">
        <Image
          src="/images/hero-piano.jpg"
          alt="그랜드 피아노가 놓인 학원 레슨실"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[68%_center] animate-[hero-in_1.1s_ease-out]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-zinc-950/78 via-zinc-950/45 to-zinc-950/15"
          aria-hidden
        />
        <div className="relative mx-auto flex min-h-[min(92dvh,880px)] max-w-5xl flex-col justify-end px-4 pb-16 pt-28 sm:px-6 sm:pb-24 sm:pt-32">
          <p className="font-[family-name:var(--font-display)] animate-[fade-up_0.75s_ease-out] text-sm font-medium tracking-[0.18em] text-violet-200 sm:text-base">
            Pianist Are Here
          </p>
          <ul className="mt-4 flex flex-wrap gap-2 animate-[fade-up_0.75s_ease-out_0.06s_both]">
            {["1:1 레슨", "입시 준비", "취미 과정", "무료 상담"].map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-zinc-100 backdrop-blur-sm sm:text-sm"
              >
                {tag}
              </li>
            ))}
          </ul>
          <h1 className="mt-5 max-w-xl animate-[fade-up_0.75s_ease-out_0.12s_both] font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.15] tracking-tight text-white sm:text-6xl">
            소리로 자라는
            <br />
            피아노 학원
          </h1>
          <p className="mt-5 max-w-md animate-[fade-up_0.75s_ease-out_0.2s_both] text-base leading-7 text-zinc-200 sm:text-lg">
            기초부터 입시·취미까지. 한 명 한 명 맞춤 레슨으로 꾸준히 쌓습니다.
          </p>
          <div className="mt-9 flex flex-wrap gap-3 animate-[fade-up_0.75s_ease-out_0.28s_both]">
            <Link
              href="/consult"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-violet-600 px-6 text-sm font-semibold text-white transition hover:bg-violet-500"
            >
              무료 상담 신청
            </Link>
            <a
              href="#story"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-white/35 bg-white/10 px-6 text-sm font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              학원 이야기
            </a>
          </div>
        </div>
      </section>

      <section id="story" className="scroll-mt-20">
        <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-14">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image
              src="/images/lesson-duo.jpg"
              alt="피아노 앞에서 함께하는 1:1 레슨"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-wide text-violet-700">레슨 철학</p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
              연습량보다
              <br />
              방향이 먼저입니다
            </h2>
            <p className="mt-5 text-base leading-7 text-zinc-600">
              연령·목표·스케줄에 맞춰 진도와 숙제를 조정합니다. 초보·취미·입시
              트랙을 나누고, 원장과 담당 강사가 진도와 연습 습관을 함께
              점검합니다.
            </p>
            <ul className="mt-8 space-y-4 text-sm leading-6 text-zinc-700 sm:text-base">
              {[
                "1:1 맞춤 레슨으로 속도·난이도 조절",
                "기초부터 입시까지 단계별 커리큘럼",
                "원장·강사 케어로 꾸준한 루틴 유지",
              ].map((line) => (
                <li key={line} className="flex gap-3 border-b border-zinc-200 pb-4 last:border-0">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-violet-600" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section
        id="curriculum"
        className="relative overflow-hidden border-y border-zinc-200 bg-zinc-900 text-white"
      >
        <div className="absolute inset-0 opacity-35">
          <Image
            src="/images/keys-close.jpg"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-center"
            aria-hidden
          />
        </div>
        <div className="absolute inset-0 bg-zinc-950/75" aria-hidden />
        <div className="relative mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-sm font-semibold tracking-wide text-violet-300">커리큘럼</p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight sm:text-4xl">
            레벨에 맞는 한 걸음
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-6 text-zinc-300 sm:text-base">
            지금 단계에서 필요한 것만 단단히. 다음 단계는 준비가 됐을 때.
          </p>
          <div className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-10">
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
            ].map((track, i) => (
              <div key={track.level} className="border-t border-white/20 pt-5">
                <p className="text-xs font-medium tracking-[0.2em] text-violet-300">
                  0{i + 1}
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold">
                  {track.level}
                </h3>
                <ul className="mt-4 space-y-2 text-sm leading-6 text-zinc-300">
                  {track.items.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
          운영 안내
        </h2>
        <dl className="mt-8 grid gap-x-10 gap-y-6 border-t border-zinc-200 pt-8 text-sm sm:grid-cols-2">
          {[
            ["수업 시간", "평일·토요일 10:00 – 21:00 (일요일·공휴일 휴무)"],
            ["수업 형태", "개인 레슨 30분 / 40분 / 50분"],
            ["위치", "서울시 ○○구 ○○로 00 (데모 주소)"],
            ["문의", "02-0000-0000 · hello@pianistarehere.demo"],
          ].map(([dt, dd]) => (
            <div key={dt}>
              <dt className="font-semibold text-zinc-900">{dt}</dt>
              <dd className="mt-1.5 leading-6 text-zinc-600">{dd}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-14 overflow-hidden rounded-3xl bg-violet-700">
          <div className="flex flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-10">
            <div>
              <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-white">
                첫 상담은 무료입니다
              </p>
              <p className="mt-2 text-sm leading-6 text-violet-100">
                레벨 체크 후 맞춤 수강 플랜을 안내해 드립니다.
              </p>
            </div>
            <Link
              href="/consult"
              className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-white px-6 text-sm font-semibold text-violet-800 transition hover:bg-violet-50"
            >
              상담 신청하기
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
