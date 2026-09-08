import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password", () => {
  it("verifies matching password", async () => {
    const hash = await hashPassword("director");
    expect(await verifyPassword("director", hash)).toBe(true);
    expect(await verifyPassword("nope", hash)).toBe(false);
  });
});
