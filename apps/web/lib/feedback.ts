export type NoticeKind = "success" | "error";

export function mutationNotice(
  ok: boolean,
  success: string,
  fail: string,
): { kind: NoticeKind; text: string } {
  return { kind: ok ? "success" : "error", text: ok ? success : fail };
}

export type ConfirmKind = "void" | "hold" | "release" | "logout" | "scheduleConflict";

export type ConfirmCopy = {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive: boolean;
};

export function confirmCopy(kind: ConfirmKind): ConfirmCopy {
  const cancelLabel = "닫기";
  if (kind === "void") {
    return {
      title: "수업 취소",
      description: "이 수업을 취소하면 잔여 회차가 복구됩니다.",
      confirmLabel: "취소 확정",
      cancelLabel,
      destructive: true,
    };
  }
  if (kind === "hold") {
    return {
      title: "홀딩 적용",
      description: "홀딩 일수만큼 만료일이 연장되고, 홀딩 중에는 +1회가 막힙니다.",
      confirmLabel: "홀딩",
      cancelLabel,
      destructive: false,
    };
  }
  if (kind === "release") {
    return {
      title: "홀딩 해제",
      description: "홀딩을 해제하면 다시 수업을 입력할 수 있습니다.",
      confirmLabel: "해제",
      cancelLabel,
      destructive: false,
    };
  }
  if (kind === "scheduleConflict") {
    return {
      title: "수업 일정 중복",
      description: "같은 시간에 교사 또는 레슨실이 겹칩니다.",
      confirmLabel: "그래도 변경",
      cancelLabel: "다시 확인",
      destructive: false,
    };
  }
  return {
    title: "로그아웃",
    description: "지금 계정에서 나갑니다.",
    confirmLabel: "로그아웃",
    cancelLabel,
    destructive: false,
  };
}
