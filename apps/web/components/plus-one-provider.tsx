"use client";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type PlusOneFields = { content: string; note: string };

type AskPlusOne = (opts?: {
  studentName?: string;
}) => Promise<PlusOneFields | null>;

const PlusOneContext = createContext<AskPlusOne | null>(null);

export function usePlusOne(): AskPlusOne {
  const ctx = useContext(PlusOneContext);
  if (!ctx) throw new Error("usePlusOne outside provider");
  return ctx;
}

export function PlusOneProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [content, setContent] = useState("");
  const [note, setNote] = useState("");
  const resolveRef = useRef<(value: PlusOneFields | null) => void>(() => {});
  const settled = useRef(true);

  const ask = useCallback<AskPlusOne>((opts) => {
    return new Promise((resolve) => {
      settled.current = false;
      resolveRef.current = resolve;
      setStudentName(opts?.studentName ?? "");
      setContent("");
      setNote("");
      setOpen(true);
    });
  }, []);

  function finish(value: PlusOneFields | null) {
    if (settled.current) return;
    settled.current = true;
    setOpen(false);
    resolveRef.current(value);
  }

  return (
    <PlusOneContext.Provider value={ask}>
      {children}
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) finish(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>수업 +1회</AlertDialogTitle>
            <AlertDialogDescription>
              {studentName
                ? `${studentName} 수업 내용·비고를 적고 저장하세요. 비워도 됩니다.`
                : "수업 내용·비고를 적고 저장하세요. 비워도 됩니다."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-2 px-1">
            <label className="text-xs text-zinc-500">
              수업내용
              <textarea
                className="mt-1 min-h-20 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
                placeholder="예: 하농 31 · 바이엘 48"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                autoFocus
              />
            </label>
            <label className="text-xs text-zinc-500">
              비고
              <textarea
                className="mt-1 min-h-16 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
                placeholder="예: 손 자세, 숙제, 보호자 전달"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => finish(null)}>취소</AlertDialogCancel>
            <button
              type="button"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-violet-700 px-4 text-sm font-semibold text-white"
              onClick={() =>
                finish({ content: content.trim(), note: note.trim() })
              }
            >
              +1 저장
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PlusOneContext.Provider>
  );
}
