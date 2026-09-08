import { NextResponse } from "next/server";
import { AuthError, requireSession } from "@/lib/db/access";

export async function GET() {
  try {
    const user = await requireSession();
    return NextResponse.json({
      ok: true,
      profile: {
        id: user.userId,
        role: user.role,
        name: user.name,
        loginId: user.loginId,
      },
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json(
        { ok: false, reason: e.message },
        { status: 401 },
      );
    }
    throw e;
  }
}
