import { describe, expect, test } from "vitest";
import {
  defaultAcademySettings,
  feeForMonths,
  normalizeAcademySettings,
} from "./academy-settings";

describe("academy settings", () => {
  test("default has rooms fees weekdays", () => {
    const s = defaultAcademySettings();
    expect(s.rooms).toContain("레슨실1");
    expect(s.fees["3"]).toBe(360000);
    expect(s.openWeekdays).toEqual([1, 2, 3, 4, 5, 6]);
  });

  test("feeForMonths reads months key", () => {
    expect(feeForMonths(defaultAcademySettings(), 6)).toBe(720000);
  });

  test("normalize drops empty rooms and bad weekdays", () => {
    const s = normalizeAcademySettings({
      rooms: [" 홀 ", "", "레슨실3"],
      fees: { "1": -10, "2": 200000, "3": 360000, "6": 720000, "12": 1440000 },
      openWeekdays: [8, 3, 3, 1],
    });
    expect(s.rooms).toEqual(["홀", "레슨실3"]);
    expect(s.fees["1"]).toBe(120000);
    expect(s.fees["2"]).toBe(200000);
    expect(s.openWeekdays).toEqual([1, 3]);
  });
});
