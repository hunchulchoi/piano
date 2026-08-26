import { describe, expect, test } from "vitest";
import { resizeBounds } from "./photo";

describe("resizeBounds", () => {
  test("keeps small image", () => {
    expect(resizeBounds(400, 300, 512)).toEqual({ width: 400, height: 300 });
  });

  test("scales down landscape to maxSide", () => {
    expect(resizeBounds(2000, 1000, 512)).toEqual({ width: 512, height: 256 });
  });

  test("scales down portrait to maxSide", () => {
    expect(resizeBounds(800, 1600, 512)).toEqual({ width: 256, height: 512 });
  });
});
