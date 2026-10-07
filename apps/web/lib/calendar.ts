export type CalendarDay = {
  iso: string;
  day: number;
  inMonth: boolean;
};

function isoDate(year: number, monthIndex: number, day: number): string {
  return new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
}

export function calendarDays(month: string): CalendarDay[] {
  const [year, monthNumber] = month.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const cellCount = firstWeekday + daysInMonth > 35 ? 42 : 35;

  return Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstWeekday + 1;
    const iso = isoDate(year, monthNumber - 1, day);
    return {
      iso,
      day: Number(iso.slice(8, 10)),
      inMonth: iso.startsWith(month),
    };
  });
}

export function moveMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return isoDate(year, monthNumber - 1 + delta, 1).slice(0, 7);
}

export function weekdayOf(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

