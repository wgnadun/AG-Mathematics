import { describe, expect, it } from "vitest";
import { colomboMonth, resolveRange, summarizeRevenue } from "./summary";

describe("colomboMonth", () => {
  it("uses Sri Lanka time, not UTC", () => {
    // 2026-03-31 20:00 UTC is already 2026-04-01 01:30 in Colombo
    expect(colomboMonth(new Date("2026-03-31T20:00:00Z"))).toBe("2026-04");
    expect(colomboMonth(new Date("2026-01-10T00:00:00Z"), -1)).toBe("2025-12");
    expect(colomboMonth(new Date("2026-12-10T00:00:00Z"), 1)).toBe("2027-01");
  });
});

describe("summarizeRevenue", () => {
  const now = new Date("2026-11-16T05:00:00Z");
  const rows = [
    { month: "2026-11", type: "monthly" as const, total: 500000, n: 5 },
    { month: "2026-11", type: "recording" as const, total: 20000, n: 2 },
    { month: "2026-10", type: "monthly" as const, total: 300000, n: 3 },
    { month: "2024-01", type: "monthly" as const, total: 100000, n: 1 }, // outside the 12-month window
  ];
  const s = summarizeRevenue(rows, now);

  it("totals", () => {
    expect(s.allTimeMinor).toBe(920000);
    expect(s.thisMonthMinor).toBe(520000);
    expect(s.lastMonthMinor).toBe(300000);
    expect(s.byType).toEqual({ monthlyMinor: 900000, recordingMinor: 20000 });
    expect(s.approvedCount).toBe(11);
  });

  it("series is 12 months, oldest first, with empty months filled and old data excluded", () => {
    expect(s.series).toHaveLength(12);
    expect(s.series[0].month).toBe("2025-12");
    expect(s.series[11]).toMatchObject({ month: "2026-11", monthlyMinor: 500000, recordingMinor: 20000, totalMinor: 520000, count: 7 });
    expect(s.series[5]).toMatchObject({ month: "2026-05", totalMinor: 0, count: 0 });
  });
});

describe("resolveRange", () => {
  const now = new Date("2026-11-16T05:00:00Z");
  it("defaults to the last 12 months", () => expect(resolveRange(undefined, undefined, now)).toEqual({ from: "2025-12", to: "2026-11" }));
  it("ignores invalid input", () => expect(resolveRange("junk", "2026-13", now)).toEqual({ from: "2025-12", to: "2026-11" }));
  it("fixes from > to", () => expect(resolveRange("2026-09", "2026-03", now)).toEqual({ from: "2026-03", to: "2026-03" }));
  it("caps the span at 36 months, keeping the most recent", () => expect(resolveRange("2015-01", "2026-11", now)).toEqual({ from: "2023-12", to: "2026-11" }));
});

describe("summarizeRevenue with a custom range", () => {
  const now = new Date("2026-11-16T05:00:00Z");
  const rows = [
    { month: "2026-11", type: "monthly" as const, total: 500000, n: 5 },
    { month: "2026-08", type: "recording" as const, total: 20000, n: 2 },
    { month: "2026-02", type: "monthly" as const, total: 100000, n: 1 },
  ];
  it("period totals cover only the range; this month stays relative to now", () => {
    const s = summarizeRevenue(rows, now, { from: "2026-07", to: "2026-09" });
    expect(s.series.map((p) => p.month)).toEqual(["2026-07", "2026-08", "2026-09"]);
    expect(s.periodMinor).toBe(20000);
    expect(s.periodCount).toBe(2);
    expect(s.thisMonthMinor).toBe(500000);
  });
});
