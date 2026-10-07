"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { confirmCopy, type ConfirmCopy, type ConfirmKind } from "@/lib/feedback";
import { CircleAlert, LogOut, Pause, Play } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";

type Ask = (kind: ConfirmKind, patch?: Partial<ConfirmCopy>) => Promise<boolean>;

const ConfirmContext = createContext<Ask | null>(null);

export function useConfirm(): Ask {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm outside provider");
  return ctx;
}

const ICONS = {
  void: CircleAlert,
  hold: Pause,
  release: Play,
  logout: LogOut,
  scheduleConflict: CircleAlert,
} as const;

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ConfirmKind>("logout");
  const [copy, setCopy] = useState<ConfirmCopy>(confirmCopy("logout"));
  const resolveRef = useRef<(value: boolean) => void>(() => {});
  const settled = useRef(true);

  const ask = useCallback<Ask>((nextKind, patch) => {
    return new Promise((resolve) => {
      settled.current = false;
      resolveRef.current = resolve;
      setKind(nextKind);
      setCopy({ ...confirmCopy(nextKind), ...patch });
      setOpen(true);
    });
  }, []);

  function finish(value: boolean) {
    if (settled.current) return;
    settled.current = true;
    setOpen(false);
    resolveRef.current(value);
  }

  const Icon = ICONS[kind];

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) finish(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia
              className={
                copy.destructive ? "bg-red-50 text-red-600" : "bg-violet-50 text-violet-700"
              }
            >
              <Icon />
            </AlertDialogMedia>
            <AlertDialogTitle>{copy.title}</AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-line">
              {copy.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => finish(false)}>{copy.cancelLabel}</AlertDialogCancel>
            <AlertDialogAction
              variant={copy.destructive ? "destructive" : "default"}
              onClick={() => finish(true)}
            >
              {copy.confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext.Provider>
  );
}
