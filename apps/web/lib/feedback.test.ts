import { describe, expect, test } from "vitest";
import { confirmCopy, mutationNotice } from "./feedback";

describe("mutationNotice", () => {
  test("ok uses success text", () => {
    expect(mutationNotice(true, "수업 +1 완료", "수강권 없음")).toEqual({
      kind: "success",
      text: "수업 +1 완료",
    });
  });

  test("fail uses fail text", () => {
    expect(mutationNotice(false, "수업 +1 완료", "수강권 없음")).toEqual({
      kind: "error",
      text: "수강권 없음",
    });
  });
});

describe("confirmCopy", () => {
  test("void is destructive cancel restore", () => {
    expect(confirmCopy("void")).toEqual({
      title: "수업 취소",
      description: "이 수업을 취소하면 잔여 회차가 복구됩니다.",
      confirmLabel: "취소 확정",
      cancelLabel: "닫기",
      destructive: true,
    });
  });

  test("hold extends expiry", () => {
    expect(confirmCopy("hold")).toMatchObject({
      title: "홀딩 적용",
      confirmLabel: "홀딩",
      destructive: false,
    });
  });

  test("logout confirms", () => {
    expect(confirmCopy("logout")).toMatchObject({
      title: "로그아웃",
      confirmLabel: "로그아웃",
      destructive: false,
    });
  });
});
