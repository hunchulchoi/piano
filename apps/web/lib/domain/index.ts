export type PassStatus = "active" | "held" | "expired" | "cancelled";
export type PassMonths = 1 | 2 | 3 | 6 | 12;
export type CompleteBlockReason =
  | "ok"
  | "no_remaining"
  | "expired"
  | "held"
  | "cancelled";

export function remainingLessons(total: number, doneCount: number): number {
  return Math.max(0, total - doneCount);
}

export function defaultTotalLessons(months: PassMonths): number {
  return months * 4;
}

export function addCalendarMonths(isoDate: string, months: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const targetMonthIndex = month - 1 + months;
  const lastDay = new Date(Date.UTC(year, targetMonthIndex + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDay);
  const result = new Date(Date.UTC(year, targetMonthIndex, clampedDay));
  return result.toISOString().slice(0, 10);
}

export function applyHoldDays(endOn: string, days: number): string {
  const [year, month, day] = endOn.split("-").map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + days));
  return result.toISOString().slice(0, 10);
}

export function canCompleteLesson(input: {
  remaining: number;
  endOn: string;
  today: string;
  passStatus: PassStatus;
}): CompleteBlockReason {
  if (input.passStatus === "held") return "held";
  if (input.passStatus === "cancelled") return "cancelled";
  if (input.passStatus === "expired" || input.today > input.endOn) {
    return "expired";
  }
  if (input.remaining <= 0) return "no_remaining";
  return "ok";
}

export function isoWeekday(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function isScheduledToday(
  schedule: { weekday: number; active: boolean },
  todayWeekday: number,
): boolean {
  return schedule.active && schedule.weekday === todayWeekday;
}

export type ExpiryStatus = "expired" | "expiring" | "ok";

export function expiryStatus(endOn: string, today: string): ExpiryStatus {
  if (today > endOn) return "expired";
  if (endOn.slice(0, 7) === today.slice(0, 7)) return "expiring";
  return "ok";
}

export function daysToWeeks(days: number): number {
  return Math.round(days / 7);
}

export const HOLD_QUOTA_WEEKS = 3;

