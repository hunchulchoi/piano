"use client";

import { toast } from "sonner";
import { mutationNotice } from "@/lib/feedback";
import { reasonLabel } from "@/lib/labels";

export function notifyMutation(ok: boolean, success: string, fail: string) {
  const { kind, text } = mutationNotice(ok, success, fail);
  if (kind === "success") toast.success(text);
  else toast.error(text);
}

export function notifyCommand(
  result: { ok: true } | { ok: false; reason: string },
  success: string,
) {
  notifyMutation(result.ok, success, result.ok ? "" : reasonLabel(result.reason));
}

export function notifyError(text: string) {
  toast.error(text);
}

export function notifySuccess(text: string) {
  toast.success(text);
}
