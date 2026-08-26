"use client";

import { Shell } from "@/components/shell";
import { NOTICES } from "@/lib/labels";
import { Megaphone } from "lucide-react";

export default function NoticesPage() {
  return (
    <Shell>
      <h1 className="text-lg font-bold">공지사항</h1>
      <ul className="mt-4 space-y-3">
        {NOTICES.map((n) => (
          <li key={n.id} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-xs text-zinc-400">{n.date}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 font-semibold">
              <Megaphone className="size-4 text-violet-600" />
              {n.title}
            </p>
            <p className="mt-2 text-sm text-zinc-600">{n.body}</p>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
