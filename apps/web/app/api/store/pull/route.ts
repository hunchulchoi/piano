import { NextResponse } from "next/server";
import { AuthError, requireSession } from "@/lib/db/access";
import { pullStoreData } from "@/lib/db/pull";

export async function POST() {
  try {
    const actor = await requireSession();
    const data = await pullStoreData(actor);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json(
        { ok: false, reason: e.message },
        { status: 401 },
      );
    }
    const reason = e instanceof Error ? e.message : "pull failed";
    return NextResponse.json({ ok: false, reason }, { status: 500 });
  }
}
