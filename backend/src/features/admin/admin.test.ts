import { describe, expect, it } from "vitest";
import { newStudentSchema } from "./admin";

describe("newStudentSchema", () => {
  const ok = { email: "A@B.com", password: "longenough", fullName: "Test Student", phone: "0771234567", grade: "Grade 9" };
  const s = newStudentSchema();
  it("accepts a valid student and lowercases the email", () => {
    const r = s.safeParse(ok);
    expect(r.success && r.data.email).toBe("a@b.com");
  });
  it("rejects short passwords, bad phones and grades outside 6-11", () => {
    expect(s.safeParse({ ...ok, password: "short" }).success).toBe(false);
    expect(s.safeParse({ ...ok, phone: "12345" }).success).toBe(false);
    expect(s.safeParse({ ...ok, grade: "A/L" }).success).toBe(false);
    expect(s.safeParse({ ...ok, grade: "Grade 12" }).success).toBe(false);
  });
});

import { batchSchema } from "./admin";
import { GRADES } from "@ag/shared";

describe("batchSchema grade", () => {
  const base = {
    courseId: "3ace7143-a1f2-494d-90b8-92f3b8f1f975", name: "Batch", mode: "physical" as const,
    monthlyFeeMinor: 250000, published: false, schedules: [],
  };
  it("offers exactly Grade 6 to Grade 11", () => {
    expect([...GRADES]).toEqual(["Grade 6", "Grade 7", "Grade 8", "Grade 9", "Grade 10", "Grade 11"]);
  });
  it("accepts each listed grade", () => {
    for (const g of GRADES) expect(batchSchema.safeParse({ ...base, grade: g }).success).toBe(true);
  });
  it("rejects A/L, other grades, free text and a missing grade", () => {
    for (const g of ["A/L", "Grade 5", "Grade 12", "grade 11", "", "Grade 11 "])
      expect(batchSchema.safeParse({ ...base, grade: g }).success).toBe(false);
    expect(batchSchema.safeParse(base).success).toBe(false);
  });
});
