import { describe, expect, it } from "vitest";
import { signSession, verifySession } from "./session";

const SECRET = "test-secret-at-least-16";

describe("session", () => {
  it("round-trips userId", () => {
    const token = signSession("user-1", SECRET, 1_000_000);
    expect(verifySession(token, SECRET, 1_000_000)).toEqual({ userId: "user-1" });
  });

  it("rejects tampered token", () => {
    const token = signSession("user-1", SECRET, 1_000_000);
    expect(verifySession(token + "x", SECRET, 1_000_000)).toBeNull();
  });

  it("rejects expired token", () => {
    const token = signSession("user-1", SECRET, 1_000_000);
    expect(
      verifySession(token, SECRET, 1_000_000 + 8 * 24 * 60 * 60 * 1000),
    ).toBeNull();
  });
});
