import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function supabaseSecretKey(): string | undefined {
  return process.env.SUPABASE_SECRET_KEY;
}

export function getAdminSupabase(): SupabaseClient | null {
  if (typeof window !== "undefined") return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = supabaseSecretKey();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
