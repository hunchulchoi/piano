import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "piano_session";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function b64url(buf: Buffer | string): string {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromB64url(s: string): Buffer {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  return Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
}

export function signSession(
  userId: string,
  secret: string,
  nowMs = Date.now(),
): string {
  const exp = nowMs + MAX_AGE_MS;
  const payload = b64url(`${userId}.${exp}`);
  const sig = b64url(createHmac("sha256", secret).update(payload).digest());
  return `${payload}.${sig}`;
}

export function verifySession(
  token: string,
  secret: string,
  nowMs = Date.now(),
): { userId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = b64url(
    createHmac("sha256", secret).update(payload).digest(),
  );
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const raw = fromB64url(payload).toString("utf8");
  const dot = raw.lastIndexOf(".");
  if (dot < 0) return null;
  const userId = raw.slice(0, dot);
  const exp = Number(raw.slice(dot + 1));
  if (!userId || !Number.isFinite(exp) || nowMs > exp) return null;
  return { userId };
}
