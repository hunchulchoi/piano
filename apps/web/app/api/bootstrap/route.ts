import { getAdminSupabase } from "@/lib/supabase/admin";
import { authEmail } from "@/lib/supabase/client";
import { DEMO_USERS } from "@/lib/supabase/demo-users";
import { NextResponse } from "next/server";

export async function POST() {
  const admin = getAdminSupabase();
  if (!admin) {
    return NextResponse.json(
      { ok: false, reason: "SUPABASE_SECRET_KEY missing" },
      { status: 500 },
    );
  }

  for (const [loginId, spec] of Object.entries(DEMO_USERS)) {
    const { error } = await admin.auth.admin.createUser({
      email: authEmail(loginId),
      password: spec.password,
      email_confirm: true,
      user_metadata: { name: spec.name, role: spec.role },
    });
    if (
      error &&
      !/already|registered|exists|duplicate/i.test(error.message)
    ) {
      return NextResponse.json({ ok: false, reason: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true });
}
