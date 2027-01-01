import { useEffect, useMemo, useState } from "react";
import { GRADES } from "@ag/shared";
import { api } from "../../../lib/api/client";
import { formatLkr } from "../../../app/config/config";
import { EmptyState } from "../../../components/shared/Section";

type Point = { month: string; monthlyMinor: number; recordingMinor: number; totalMinor: number; count: number };
type Revenue = {
  periodMinor: number; periodCount: number; range: { from: string; to: string };
  allTimeMinor: number; thisMonthMinor: number; lastMonthMinor: number; approvedCount: number;
  byType: { monthlyMinor: number; recordingMinor: number };
  series: Point[];
  pending: { totalMinor: number; count: number };
  topClasses: { id: string; name: string; grade: string; courseTitle: string; total: number; n: number }[];
  topLessons: { id: string; title: string; total: number; n: number }[];
};

const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-LK", { month: "short", year: "2-digit", timeZone: "UTC" });

type Batch = { id: string; courseTitle: string; name: string; grade: string };

const thisMonth = (offset = 0) => {
  const d = new Date(Date.now() + 5.5 * 3600_000); // Asia/Colombo
  const m = d.getUTCMonth() + offset;
  return `${d.getUTCFullYear() + Math.floor(m / 12)}-${String(((m % 12) + 12) % 12 + 1).padStart(2, "0")}`;
};
const PRESETS: Record<string, { label: string; range: () => [string, string] }> = {
  "3": { label: "Last 3 months", range: () => [thisMonth(-2), thisMonth()] },
  "6": { label: "Last 6 months", range: () => [thisMonth(-5), thisMonth()] },
  "12": { label: "Last 12 months", range: () => [thisMonth(-11), thisMonth()] },
  year: { label: "This year", range: () => [`${thisMonth().slice(0, 4)}-01`, thisMonth()] },
  "36": { label: "Last 3 years", range: () => [thisMonth(-35), thisMonth()] },
  custom: { label: "Custom range…", range: () => [thisMonth(-11), thisMonth()] },
};

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="eyebrow">{label}</p>
      <p className="mt-1 text-2xl font-display font-extrabold">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

export default function AdminRevenue() {
  const [data, setData] = useState<Revenue | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [preset, setPreset] = useState("12");
  const [custom, setCustom] = useState<[string, string]>([thisMonth(-11), thisMonth()]);
  const [type, setType] = useState("");
  const [grade, setGrade] = useState("");
  const [batchId, setBatchId] = useState("");

  useEffect(() => { api<{ data: Batch[] }>("/admin/batches").then((r) => setBatches(r.data)).catch(() => undefined); }, []);
  const classOptions = useMemo(() => batches.filter((b) => !grade || b.grade === grade), [batches, grade]);

  const [from, to] = preset === "custom" ? custom : PRESETS[preset].range();
  const query = new URLSearchParams({ from, to, ...(type && { type }), ...(grade && { grade }), ...(batchId && { batchId }) }).toString();
  const filtered = preset !== "12" || !!type || !!grade || !!batchId;
  const reset = () => { setPreset("12"); setType(""); setGrade(""); setBatchId(""); };

  useEffect(() => {
    let live = true;
    setLoading(true); setError(false);
    api<Revenue>(`/admin/revenue?${query}`)
      .then((r) => { if (live) setData(r); })
      .catch(() => { if (live) setError(true); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [query]);

  if (error && !data) return <p role="alert" className="text-sm text-brand">Could not load revenue.</p>;
  if (!data) return <div className="h-48 max-w-5xl animate-pulse rounded-xl bg-paper" />;
  const sel = "h-11 rounded-lg border border-line bg-white px-3 text-sm";

  const max = Math.max(1, ...data.series.map((p) => p.totalMinor));
  const change = data.lastMonthMinor > 0 ? Math.round(((data.thisMonthMinor - data.lastMonthMinor) / data.lastMonthMinor) * 100) : null;

  return (
    <div className="max-w-5xl">
      <h1 className="page-title">Revenue</h1>
      <p className="mt-1 text-sm text-muted">Counts approved payments only, dated by approval (Sri Lanka time). Pending slips are shown separately. Top lists follow the selected period.</p>

      <div className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-4" role="group" aria-label="Filters">
        <label className="text-xs font-semibold text-muted">Period
          <select className={`${sel} mt-1 block`} value={preset} onChange={(e) => setPreset(e.target.value)}>
            {Object.entries(PRESETS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select></label>
        {preset === "custom" && (<>
          <label className="text-xs font-semibold text-muted">From
            <input type="month" className={`${sel} mt-1 block`} value={custom[0]} max={custom[1]} onChange={(e) => e.target.value && setCustom([e.target.value, custom[1]])} /></label>
          <label className="text-xs font-semibold text-muted">To
            <input type="month" className={`${sel} mt-1 block`} value={custom[1]} min={custom[0]} max={thisMonth()} onChange={(e) => e.target.value && setCustom([custom[0], e.target.value])} /></label>
        </>)}
        <label className="text-xs font-semibold text-muted">Type
          <select className={`${sel} mt-1 block`} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Classes &amp; lessons</option><option value="monthly">Monthly classes</option><option value="recording">Past lessons</option>
          </select></label>
        <label className="text-xs font-semibold text-muted">Grade
          <select className={`${sel} mt-1 block`} value={grade} onChange={(e) => { setGrade(e.target.value); setBatchId(""); }}>
            <option value="">All grades</option>{GRADES.map((g) => <option key={g}>{g}</option>)}
          </select></label>
        <label className="min-w-0 text-xs font-semibold text-muted">Class
          <select className={`${sel} mt-1 block max-w-full sm:max-w-64`} value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            <option value="">All classes</option>
            {classOptions.map((b) => <option key={b.id} value={b.id}>{b.grade} · {b.courseTitle} — {b.name}</option>)}
          </select></label>
        {filtered && <button onClick={reset} className="h-11 rounded-full border border-line px-4 text-sm font-semibold">Reset</button>}
        {(grade || batchId) && <p className="basis-full text-xs text-muted">Grade and class filters leave out past lessons that are not attached to a class.</p>}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-brand">Could not refresh. Showing the previous results.</p>}

      <div className={`mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
        <Tile label="Selected period" value={formatLkr(data.periodMinor)} note={`${monthLabel(data.range.from)} – ${monthLabel(data.range.to)} · ${data.periodCount} payment${data.periodCount === 1 ? "" : "s"}`} />
        <Tile label="This month" value={formatLkr(data.thisMonthMinor)} note={change === null ? "No revenue last month" : `${change >= 0 ? "+" : ""}${change}% vs last month`} />
        <Tile label="Last month" value={formatLkr(data.lastMonthMinor)} />
        <Tile label="Awaiting approval" value={formatLkr(data.pending.totalMinor)} note={`${data.pending.count} pending slip${data.pending.count === 1 ? "" : "s"}`} />
      </div>

      <section className={`mt-6 rounded-xl bg-white p-5 ${loading ? "opacity-60" : ""}`} aria-labelledby="monthly-h">
        <h2 id="monthly-h" className="font-bold">{monthLabel(data.range.from)} – {monthLabel(data.range.to)}</h2>
        <div className="mt-2 flex gap-4 text-xs text-muted">
          <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-sm bg-brand" />Monthly classes</span>
          <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-sm bg-ink" />Past lessons</span>
        </div>
        <div className="mt-4 flex h-48 items-end gap-px overflow-x-auto sm:gap-1" role="img" aria-label="Revenue per month, see the table below for values">
          {data.series.map((p) => (
            <div key={p.month} className="flex h-full min-w-1 flex-1 flex-col items-center justify-end" title={`${monthLabel(p.month)}: ${formatLkr(p.totalMinor)}`}>
              <div className="flex w-full flex-col justify-end" style={{ height: `${(p.totalMinor / max) * 100}%` }}>
                <div className="w-full bg-ink" style={{ flexGrow: p.recordingMinor }} />
                <div className="w-full rounded-t-sm bg-brand" style={{ flexGrow: p.monthlyMinor }} />
              </div>
              {data.series.length <= 18 && <span className="mt-1 hidden text-[10px] sm:block sm:whitespace-nowrap text-muted">{monthLabel(p.month).split(" ")[0]}</span>}
            </div>
          ))}
        </div>
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold">Show values</summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-muted"><tr><th className="py-2">Month</th><th>Classes</th><th>Past lessons</th><th>Total</th><th>Payments</th></tr></thead>
              <tbody>
                {[...data.series].reverse().map((p) => (
                  <tr key={p.month} className="border-t border-line">
                    <td className="py-2">{monthLabel(p.month)}</td><td>{formatLkr(p.monthlyMinor)}</td><td>{formatLkr(p.recordingMinor)}</td>
                    <td className="font-semibold">{formatLkr(p.totalMinor)}</td><td>{p.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <div className={`mt-6 grid gap-4 lg:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-bold">Top classes</h2>
          {data.topClasses.length === 0 ? <div className="mt-3"><EmptyState title="No class revenue yet" text="Approved monthly payments appear here." /></div> : (
            <ul className="mt-3 divide-y divide-line">
              {data.topClasses.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate">{c.grade} · {c.courseTitle} — {c.name}</span>
                  <span className="shrink-0 font-semibold">{formatLkr(c.total)} <span className="font-normal text-muted">({c.n})</span></span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-bold">Top past lessons</h2>
          <p className="text-xs text-muted">Classes {formatLkr(data.byType.monthlyMinor)} · Lessons {formatLkr(data.byType.recordingMinor)} (all time, current filters)</p>
          {data.topLessons.length === 0 ? <div className="mt-3"><EmptyState title="No lesson sales yet" text="Approved lesson purchases appear here." /></div> : (
            <ul className="mt-3 divide-y divide-line">
              {data.topLessons.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate">{l.title}</span>
                  <span className="shrink-0 font-semibold">{formatLkr(l.total)} <span className="font-normal text-muted">({l.n})</span></span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
