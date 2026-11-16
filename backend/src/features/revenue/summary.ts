export type RevenueRow = { month: string; type: "monthly" | "recording"; total: number; n: number };

export type MonthPoint = { month: string; monthlyMinor: number; recordingMinor: number; totalMinor: number; count: number };

export type RevenueSummary = {
  /** Sum over the selected [from, to] range. */
  periodMinor: number;
  periodCount: number;
  allTimeMinor: number;
  thisMonthMinor: number;
  lastMonthMinor: number;
  byType: { monthlyMinor: number; recordingMinor: number };
  approvedCount: number;
  series: MonthPoint[];
};

/** Current billing month key (YYYY-MM) in Asia/Colombo (UTC+05:30, no DST). */
export function colomboMonth(now = new Date(), offset = 0) {
  const d = new Date(now.getTime() + 5.5 * 3600_000);
  const m = d.getUTCMonth() + offset;
  const y = d.getUTCFullYear() + Math.floor(m / 12);
  return `${y}-${String(((m % 12) + 12) % 12 + 1).padStart(2, "0")}`;
}

export const MAX_RANGE_MONTHS = 36;

/** Inclusive list of YYYY-MM keys from `from` to `to`, oldest first. */
export function monthRange(from: string, to: string): string[] {
  const out: string[] = [];
  let [y, m] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    if (++m > 12) { m = 1; y++; }
  }
  return out;
}

/** Normalises user input: valid keys, from <= to, at most MAX_RANGE_MONTHS (the most recent months win). */
export function resolveRange(from: string | undefined, to: string | undefined, now = new Date()) {
  const ok = (s?: string) => !!s && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
  const end = ok(to) ? to! : colomboMonth(now);
  let start = ok(from) ? from! : colomboMonth(new Date(`${end}-15T00:00:00Z`), -11);
  if (start > end) start = end;
  const all = monthRange(start, end);
  return { from: all.length > MAX_RANGE_MONTHS ? all[all.length - MAX_RANGE_MONTHS] : start, to: end };
}

/**
 * Pure aggregation of approved payments grouped by (month of approval, type).
 * `series` contains every month in [from, to], oldest first, including empty months.
 * "This/last month" are always relative to `now`, independent of the selected range.
 */
export function summarizeRevenue(rows: RevenueRow[], now = new Date(), range = resolveRange(undefined, undefined, now)): RevenueSummary {
  const sum = (f: (r: RevenueRow) => boolean) => rows.filter(f).reduce((a, r) => a + r.total, 0);
  const keys = monthRange(range.from, range.to);
  const inRange = (r: RevenueRow) => r.month >= range.from && r.month <= range.to;
  const series = keys.map((month) => {
    const mine = rows.filter((r) => r.month === month);
    const monthlyMinor = mine.filter((r) => r.type === "monthly").reduce((a, r) => a + r.total, 0);
    const recordingMinor = mine.filter((r) => r.type === "recording").reduce((a, r) => a + r.total, 0);
    return { month, monthlyMinor, recordingMinor, totalMinor: monthlyMinor + recordingMinor, count: mine.reduce((a, r) => a + r.n, 0) };
  });
  const cur = colomboMonth(now), prev = colomboMonth(now, -1);
  return {
    periodMinor: sum(inRange),
    periodCount: rows.filter(inRange).reduce((a, r) => a + r.n, 0),
    allTimeMinor: sum(() => true),
    thisMonthMinor: sum((r) => r.month === cur),
    lastMonthMinor: sum((r) => r.month === prev),
    byType: { monthlyMinor: sum((r) => r.type === "monthly"), recordingMinor: sum((r) => r.type === "recording") },
    approvedCount: rows.reduce((a, r) => a + r.n, 0),
    series,
  };
}
