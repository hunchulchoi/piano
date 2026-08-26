import type { PassMonths } from "@/lib/domain";
import type { AcademySettings } from "@/lib/types";

export function defaultAcademySettings(): AcademySettings {
  return {
    rooms: ["홀", "레슨실1", "레슨실2"],
    fees: {
      "1": 120000,
      "2": 240000,
      "3": 360000,
      "6": 720000,
      "12": 1440000,
    },
    openWeekdays: [1, 2, 3, 4, 5, 6],
  };
}

export function feeForMonths(
  settings: AcademySettings,
  months: PassMonths,
): number {
  return settings.fees[String(months) as keyof AcademySettings["fees"]] ?? 0;
}

export function normalizeAcademySettings(
  input: Partial<AcademySettings> | null | undefined,
): AcademySettings {
  const base = defaultAcademySettings();
  if (!input) return base;
  const rooms = (input.rooms ?? base.rooms)
    .map((r) => r.trim())
    .filter(Boolean);
  const fees = { ...base.fees, ...(input.fees ?? {}) };
  for (const key of Object.keys(fees) as (keyof typeof fees)[]) {
    const n = Number(fees[key]);
    fees[key] = Number.isFinite(n) && n >= 0 ? n : base.fees[key];
  }
  const openWeekdays = [...new Set(input.openWeekdays ?? base.openWeekdays)]
    .filter((d) => d >= 0 && d <= 6)
    .sort((a, b) => a - b);
  return {
    rooms: rooms.length ? rooms : base.rooms,
    fees,
    openWeekdays: openWeekdays.length ? openWeekdays : base.openWeekdays,
  };
}
