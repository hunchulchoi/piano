import { describe, expect, it } from "vitest";
import { calendarDays, moveMonth, weekdayOf } from "./calendar";

describe("calendar", () => {
  it("creates a complete August 2026 calendar", () => {
    const days = calendarDays("2026-08");
    expect(days).toHaveLength(42);
    expect(days[0]).toEqual({ iso: "2026-07-26", day: 26, inMonth: false });
    expect(days.at(-1)).toEqual({ iso: "2026-09-05", day: 5, inMonth: false });
  });

  it("moves across year boundaries", () => {
    expect(moveMonth("2026-12", 1)).toBe("2027-01");
    expect(moveMonth("2026-01", -1)).toBe("2025-12");
  });

  it("uses Sunday as weekday zero", () => {
    expect(weekdayOf("2026-08-27")).toBe(4);
  });
});

