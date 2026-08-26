import { describe, expect, test } from "vitest";
import {
  addCalendarMonths,
  applyHoldDays,
  canCompleteLesson,
  defaultTotalLessons,
  daysToWeeks,
  expiryStatus,
  isoWeekday,
  remainingLessons,
  isScheduledToday,
} from "./index";

describe("remainingLessons", () => {
  test("subtracts done count from total", () => {
    expect(remainingLessons(12, 10)).toBe(2);
  });

  test("never goes below zero", () => {
    expect(remainingLessons(4, 9)).toBe(0);
  });

  test("ignores void lessons because caller passes done-only count", () => {
    expect(remainingLessons(8, 3)).toBe(5);
  });
});

describe("defaultTotalLessons", () => {
  test("uses 4 lessons per month", () => {
    expect(defaultTotalLessons(1)).toBe(4);
    expect(defaultTotalLessons(3)).toBe(12);
    expect(defaultTotalLessons(6)).toBe(24);
    expect(defaultTotalLessons(12)).toBe(48);
  });
});

describe("addCalendarMonths", () => {
  test("adds months keeping day when possible", () => {
    expect(addCalendarMonths("2024-05-10", 3)).toBe("2024-08-10");
  });

  test("clamps to last day of target month", () => {
    expect(addCalendarMonths("2024-01-31", 1)).toBe("2024-02-29");
  });
});

describe("applyHoldDays", () => {
  test("extends end date by whole days", () => {
    expect(applyHoldDays("2024-10-25", 7)).toBe("2024-11-01");
  });
});

describe("canCompleteLesson", () => {
  const base = {
    remaining: 2,
    endOn: "2026-12-31",
    today: "2026-08-26",
    passStatus: "active" as const,
  };

  test("allows active pass with remaining and not expired", () => {
    expect(canCompleteLesson(base)).toBe("ok");
  });

  test("rejects when remaining is 0", () => {
    expect(canCompleteLesson({ ...base, remaining: 0 })).toBe("no_remaining");
  });

  test("rejects when today is after endOn", () => {
    expect(canCompleteLesson({ ...base, endOn: "2026-08-25" })).toBe("expired");
  });

  test("rejects held pass", () => {
    expect(canCompleteLesson({ ...base, passStatus: "held" })).toBe("held");
  });

  test("rejects cancelled pass", () => {
    expect(canCompleteLesson({ ...base, passStatus: "cancelled" })).toBe(
      "cancelled",
    );
  });
});

describe("expiryStatus", () => {
  test("marks past endOn as expired", () => {
    expect(expiryStatus("2026-08-25", "2026-08-26")).toBe("expired");
  });

  test("marks same-month future endOn as expiring", () => {
    expect(expiryStatus("2026-08-30", "2026-08-26")).toBe("expiring");
  });

  test("marks later month as ok", () => {
    expect(expiryStatus("2026-10-25", "2026-08-26")).toBe("ok");
  });
});

describe("daysToWeeks", () => {
  test("7 days is 1 week", () => {
    expect(daysToWeeks(7)).toBe(1);
  });
});

describe("schedule", () => {
  test("isoWeekday Sunday is 0", () => {
    expect(isoWeekday("2026-08-23")).toBe(0);
  });

  test("isScheduledToday matches weekday and active", () => {
    expect(
      isScheduledToday({ weekday: 3, active: true }, isoWeekday("2026-08-26")),
    ).toBe(true);
    expect(
      isScheduledToday({ weekday: 3, active: false }, isoWeekday("2026-08-26")),
    ).toBe(false);
    expect(
      isScheduledToday({ weekday: 1, active: true }, isoWeekday("2026-08-26")),
    ).toBe(false);
  });
});
