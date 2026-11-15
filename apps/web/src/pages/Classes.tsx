import { useEffect, useState } from "react";
import { Container, EmptyState, PageHeader } from "../components/Section";
import { formatLkr } from "../lib/config";
import ClassCover from "../components/ClassCover";

type ClassItem = {
  id: string; name: string; examYear: number; mode: "physical" | "online";
  location: string | null; monthlyFeeMinor: number; courseTitle: string; imageUrl: string | null;
};

export default function Classes() {
  const [items, setItems] = useState<ClassItem[] | null>(null);
  const [error, setError] = useState(false);
  const [year, setYear] = useState("all");
  const [mode, setMode] = useState("all");

  useEffect(() => {
    fetch("/api/classes")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setItems(j.data))
      .catch(() => { setError(true); setItems([]); });
  }, []);

  const years = [...new Set((items ?? []).map((i) => i.examYear))].sort();
  const shown = (items ?? []).filter((i) => (year === "all" || String(i.examYear) === year) && (mode === "all" || i.mode === mode));
  const sel = "h-11 rounded-lg border border-line bg-white px-3 text-sm";

  return (
    <>
      <PageHeader title="Classes" subtitle="Browse published batches. Fees are set by the administrator." />
      <Container>
        <div className="mb-6 flex flex-wrap gap-3">
          <select aria-label="Exam year" className={sel} value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="all">All years</option>{years.map((y) => <option key={y}>{y}</option>)}
          </select>
          <select aria-label="Class mode" className={sel} value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="all">Physical &amp; online</option><option value="physical">Physical</option><option value="online">Online</option>
          </select>
        </div>
        {items === null && <div className="h-32 animate-pulse rounded-xl bg-paper" />}
        {error && <EmptyState title="Classes are unavailable right now" text="The server could not be reached. Please try again shortly." />}
        {items && !error && shown.length === 0 && <EmptyState title="No classes published yet" text="Check back soon." />}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c) => (
            <article key={c.id} className="overflow-hidden rounded-xl border border-line">
              <ClassCover src={c.imageUrl} alt={c.courseTitle} />
              <div className="p-5">
              <p className="text-xs font-semibold uppercase text-brand">{c.mode} · {c.examYear}</p>
              <h2 className="mt-1 text-lg font-bold">{c.courseTitle}</h2>
              <p className="text-sm text-muted">{c.name}{c.location ? ` — ${c.location}` : ""}</p>
              <p className="mt-4 text-xl font-extrabold">{formatLkr(c.monthlyFeeMinor)}<span className="text-sm font-normal text-muted"> / month</span></p>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </>
  );
}
