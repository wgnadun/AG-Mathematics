import { describe, expect, it } from "vitest";
import { computeClassAccess } from "./classStatus";

const now = new Date("2026-11-16T05:00:00Z");
const d = (s: string) => new Date(s);
const enr = (batchId: string, month: string, start: string, end: string) => ({ batchId, billingMonth: month, startsAt: d(start), expiresAt: d(end) });
const pay = (batchId: string, status: string, at: string, reason: string | null = null) => ({ batchId, billingMonth: "2026-11", status, createdAt: d(at), reason });

describe("computeClassAccess", () => {
  it("omits classes the student never interacted with", () => {
    expect(computeClassAccess([], [], now)).toEqual([]);
  });
  it("a pending slip is 'pending', never 'active'", () => {
    const r = computeClassAccess([], [pay("a", "pending", "2026-11-15T00:00:00Z")], now);
    expect(r).toHaveLength(1);
    expect(r[0].status).toBe("pending");
  });
  it("an approved enrollment covering now is 'active'", () => {
    const r = computeClassAccess([enr("a", "2026-11", "2026-10-31T18:30:00Z", "2026-11-30T18:30:00Z")], [pay("a", "approved", "2026-11-01T00:00:00Z")], now);
    expect(r[0]).toMatchObject({ status: "active", billingMonth: "2026-11" });
  });
  it("active wins over a pending slip for next month", () => {
    const r = computeClassAccess(
      [enr("a", "2026-11", "2026-10-31T18:30:00Z", "2026-11-30T18:30:00Z")],
      [pay("a", "pending", "2026-11-15T00:00:00Z")], now);
    expect(r[0].status).toBe("active");
  });
  it("paid for a future month only is 'upcoming'", () => {
    const r = computeClassAccess([enr("a", "2026-12", "2026-11-30T18:30:00Z", "2026-12-31T18:30:00Z")], [], now);
    expect(r[0].status).toBe("upcoming");
  });
  it("a rejected slip shows the admin's reason", () => {
    const r = computeClassAccess([], [pay("a", "rejected", "2026-11-14T00:00:00Z", "Amount does not match")], now);
    expect(r[0]).toMatchObject({ status: "rejected", reason: "Amount does not match" });
  });
  it("a past enrollment with nothing newer is 'expired'", () => {
    const r = computeClassAccess([enr("a", "2026-09", "2026-08-31T18:30:00Z", "2026-09-30T18:30:00Z")], [], now);
    expect(r[0]).toMatchObject({ status: "expired", billingMonth: "2026-09" });
  });
  it("keeps classes independent", () => {
    const r = computeClassAccess([enr("a", "2026-11", "2026-10-31T18:30:00Z", "2026-11-30T18:30:00Z")], [pay("b", "pending", "2026-11-15T00:00:00Z")], now);
    expect(Object.fromEntries(r.map((x) => [x.batchId, x.status]))).toEqual({ a: "active", b: "pending" });
  });
});
