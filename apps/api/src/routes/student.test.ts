import { describe, expect, it } from "vitest";
import { allowedBillingMonths, profileSchema } from "./student";

describe("allowedBillingMonths (Asia/Colombo)", () => {
  it("returns the current and next month", () => {
    expect(allowedBillingMonths(new Date("2026-11-15T10:00:00Z"))).toEqual(["2026-11", "2026-12"]);
  });
  it("uses Colombo time at the month boundary (UTC 18:30 is already the 1st locally)", () => {
    expect(allowedBillingMonths(new Date("2026-11-30T19:00:00Z"))).toEqual(["2026-12", "2027-01"]);
  });
});

describe("profileSchema", () => {
  const body = { fullName: "Akila G", phone: "0740056634", school: "TCC", alYear: 2028, consent: true as const };
  it("accepts a valid profile for the current year range", () => {
    expect(profileSchema(new Date("2026-11-16")).safeParse(body).success).toBe(true);
  });
  it("rejects past years, bad phones and missing consent", () => {
    const s = profileSchema(new Date("2026-11-16"));
    expect(s.safeParse({ ...body, alYear: 2020 }).success).toBe(false);
    expect(s.safeParse({ ...body, phone: "123" }).success).toBe(false);
    expect(s.safeParse({ ...body, consent: false }).success).toBe(false);
  });
});
