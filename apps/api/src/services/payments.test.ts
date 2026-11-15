import { describe, expect, it } from "vitest";
import { monthWindow } from "./payments";

describe("monthWindow (Asia/Colombo)", () => {
  it("starts at local midnight of the 1st and expires at local midnight of the next month", () => {
    const { startsAt, expiresAt } = monthWindow("2026-12");
    expect(startsAt.toISOString()).toBe("2026-11-30T18:30:00.000Z");
    expect(expiresAt.toISOString()).toBe("2026-12-31T18:30:00.000Z");
  });
  it("rolls over the year", () => {
    expect(monthWindow("2026-12").expiresAt.getTime()).toBe(monthWindow("2027-01").startsAt.getTime());
  });
});
