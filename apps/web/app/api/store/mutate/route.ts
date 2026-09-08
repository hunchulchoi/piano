import { NextResponse } from "next/server";
import { AuthError, requireSession } from "@/lib/db/access";
import { persistMutation } from "@/lib/db/persist";

export async function POST(req: Request) {
  try {
    const actor = await requireSession();
    const body = (await req.json()) as {
      name?: string;
      args?: unknown[];
      result?: unknown;
    };
    if (!body.name || !Array.isArray(body.args)) {
      return NextResponse.json(
        { ok: false, reason: "bad payload" },
        { status: 400 },
      );
    }
    const err = await persistMutation(
      actor,
      body.name,
      body.args,
      body.result,
    );
    if (err) {
      return NextResponse.json({ ok: false, reason: err }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json(
        { ok: false, reason: e.message },
        { status: 401 },
      );
    }
    const reason = e instanceof Error ? e.message : "mutate failed";
    return NextResponse.json({ ok: false, reason }, { status: 500 });
  }
}
