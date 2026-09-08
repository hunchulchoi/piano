export function isRemoteDb(): boolean {
  return process.env.NEXT_PUBLIC_USE_DB === "1";
}

export function sessionSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET missing");
  return s;
}

export function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL missing");
  return url;
}

/** Demo login quirk: yuna/yuna maps to yuna1234 (legacy). */
export function authPassword(loginId: string, password: string): string {
  if (loginId === "yuna" && password === "yuna") return "yuna1234";
  return password;
}
