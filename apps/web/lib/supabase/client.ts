import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function supabasePublicKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isRemoteDb(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && supabasePublicKey(),
  );
}

let browserClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = supabasePublicKey();
  if (!url || !key) return null;
  if (typeof window === "undefined") {
    return createClient(url, key);
  }
  if (!browserClient) browserClient = createClient(url, key);
  return browserClient;
}

export function authEmail(loginId: string): string {
  return loginId.includes("@") ? loginId : `${loginId}@piano.local`;
}

export function authPassword(loginId: string, password: string): string {
  if (loginId === "yuna" && password === "yuna") return "yuna1234";
  return password;
}
