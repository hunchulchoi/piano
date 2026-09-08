import { describe, expect, it } from "vitest";
import { studentWhereClause } from "./access";

describe("studentWhereClause", () => {
  it("director sees all", () => {
    const q = studentWhereClause("s", {
      userId: "d1",
      role: "director",
    });
    expect(q.sql).toBe("TRUE");
    expect(q.params).toEqual([]);
  });

  it("teacher filters by teacher_id or active schedule", () => {
    const q = studentWhereClause("s", {
      userId: "t1",
      role: "teacher",
    });
    expect(q.sql).toContain("s.teacher_id = $1");
    expect(q.params).toEqual(["t1"]);
  });
});
