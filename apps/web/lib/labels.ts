import { expiryStatus, isoWeekday, type PassMonths } from "@/lib/domain";

export function reasonLabel(reason: string): string {
  switch (reason) {
    case "held":
      return "홀딩 중";
    case "no_remaining":
      return "잔여 회차 없음";
    case "expired":
      return "수강권 만료";
    case "cancelled":
      return "수강권 취소";
    case "forbidden":
      return "권한 없음";
    case "no_pass":
      return "활성 수강권 없음";
    default:
      return reason;
  }
}

export function formatWon(amount: number): string {
  return `₩ ${amount.toLocaleString("ko-KR")}`;
}

const AVATAR_TONES = [
  "bg-sky-500",
  "bg-rose-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-indigo-500",
] as const;

export function avatarTone(name: string): string {
  let n = 0;
  for (let i = 0; i < name.length; i++) n += name.charCodeAt(i);
  return AVATAR_TONES[n % AVATAR_TONES.length];
}

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

export function formatKoreanDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${y}년 ${Number(m)}월 ${Number(d)}일 (${WEEKDAYS[isoWeekday(iso)]})`;
}

export function formatShortDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${Number(m)}/${Number(d)} (${WEEKDAYS[isoWeekday(iso)]})`;
}

export function monthChipClass(months: PassMonths | number): string {
  switch (months) {
    case 1:
      return "bg-sky-100 text-sky-800";
    case 2:
      return "bg-violet-100 text-violet-800";
    case 3:
      return "bg-amber-100 text-amber-800";
    case 6:
      return "bg-emerald-100 text-emerald-800";
    default:
      return "bg-rose-100 text-rose-800";
  }
}

export function payMethodChipClass(method: "card" | "cash"): string {
  return method === "card"
    ? "bg-emerald-100 text-emerald-800"
    : "bg-sky-100 text-sky-800";
}

export function expiryDotClass(endOn: string, today: string): string {
  const status = expiryStatus(endOn, today);
  if (status === "expired") return "bg-red-500";
  if (status === "expiring") return "bg-orange-400";
  return "bg-sky-500";
}

export function expiryTextClass(endOn: string, today: string): string {
  const status = expiryStatus(endOn, today);
  if (status === "expired") return "text-red-600";
  if (status === "expiring") return "text-orange-500";
  return "text-sky-600";
}

export const NOTICES = [
  {
    id: "n1",
    title: "8월 홀딩 신청 안내",
    body: "홀딩은 수강권 상세에서 일수를 입력하면 만료일이 자동 연장됩니다. 월 최대 3주.",
    date: "2026-08-20",
  },
  {
    id: "n2",
    title: "+1회 입력 방법",
    body: "오늘 수업 또는 내 학생 현황에서 +1회를 누르면 잔여가 차감됩니다. 잘못 누르면 기록에서 취소하세요.",
    date: "2026-08-18",
  },
  {
    id: "n3",
    title: "만료 임박 학생 확인",
    body: "만료 예정 탭에서 이번 달 끝나는 수강권을 먼저 확인하세요.",
    date: "2026-08-15",
  },
];
