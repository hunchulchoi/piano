"use client";

import { Shell } from "@/components/shell";

export default function HelpPage() {
  return (
    <Shell>
      <h1 className="text-lg font-bold">도움말</h1>
      <section className="mt-4 space-y-4 rounded-2xl bg-white p-5 text-sm leading-6 text-zinc-700 shadow-sm">
        <p>
          <strong>+1회</strong>는 오늘 수업·내 학생 현황·수업 기록 입력에서 누릅니다. 잔여 회차가
          즉시 줄어듭니다.
        </p>
        <p>
          잘못 입력하면 <strong>최근 입력 내역</strong>에서 취소합니다. 잔여가 다시 올라갑니다.
        </p>
        <p>
          <strong>홀딩</strong>은 학생 상세에서 일수를 넣으면 만료일이 그 일수만큼 연장됩니다. 홀딩
          중에는 +1회가 거부됩니다.
        </p>
        <p>원장은 결제 기록에서 월별 매출·만료·카드/현금을 보고 새 수강권을 추가합니다.</p>
      </section>
    </Shell>
  );
}
