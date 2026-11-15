import { describe, expect, it } from "vitest";
import { newStudentSchema } from "./admin";

describe("newStudentSchema", () => {
  const ok = { email: "A@B.com", password: "longenough", fullName: "Test Student", phone: "0771234567", alYear: 2028 };
  const s = newStudentSchema(new Date("2026-11-16"));
  it("accepts a valid student and lowercases the email", () => {
    const r = s.safeParse(ok);
    expect(r.success && r.data.email).toBe("a@b.com");
  });
  it("rejects short passwords, bad phones and past exam years", () => {
    expect(s.safeParse({ ...ok, password: "short" }).success).toBe(false);
    expect(s.safeParse({ ...ok, phone: "12345" }).success).toBe(false);
    expect(s.safeParse({ ...ok, alYear: 2019 }).success).toBe(false);
  });
});
