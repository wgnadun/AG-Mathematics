import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Container, EmptyState, PageHeader } from "../../../components/shared/Section";
import { GRADES } from "@ag/shared";
import { formatLkr, isPagesPreview } from "../../../app/config/config";
import { demoClasses } from "../demoCatalogue";
import ClassCover from "../../../components/shared/ClassCover";
import ClassAccessBadge from "../components/ClassAccessBadge";
import { useClassAccess } from "../classAccess";
import RecordingsList from "../../recordings/components/RecordingsList";

type ClassItem = {
  id: string; name: string; grade: string; mode: "physical" | "online";
  location: string | null; monthlyFeeMinor: number; courseTitle: string; imageUrl: string | null;
};

export default function Classes() {
  const [items, setItems] = useState<ClassItem[] | null>(null);
  const [error, setError] = useState(false);
  const [grade, setGrade] = useState("all");
  const [mode, setMode] = useState("all");
  const { access, isStudent } = useClassAccess();
  const [params, setParams] = useSearchParams();
  const past = params.get("tab") === "past";
  const tab = (on: boolean) => `h-11 rounded-lg px-5 text-sm font-semibold ${on ? "bg-ink text-white" : "border border-line bg-white"}`;

  useEffect(() => {
    if (isPagesPreview) return setItems(demoClasses);
    fetch("/api/classes")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setItems(j.data))
      .catch(() => { setError(true); setItems([]); });
  }, []);

  const shown = (items ?? []).filter((i) => (grade === "all" || i.grade === grade) && (mode === "all" || i.mode === mode));
  const sel = "h-11 rounded-lg border border-line bg-white px-3 text-sm";

  return (
    <>
      <PageHeader title="Classes" subtitle="Browse published batches. Fees are set by the administrator." />
      <Container>
        <div className="mb-6 flex gap-2" role="tablist" aria-label="Class categories">
          <button role="tab" aria-selected={!past} onClick={() => setParams({})} className={tab(!past)}>Current classes</button>
          <button role="tab" aria-selected={past} onClick={() => setParams({ tab: "past" })} className={tab(past)}>Past lessons</button>
        </div>
        {past && (
          <>
            <div className="mb-6 flex flex-wrap gap-3">
              <select aria-label="Grade" className={sel} value={grade} onChange={(e) => setGrade(e.target.value)}>
                <option value="all">All grades</option>{GRADES.map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <RecordingsList grade={grade} />
          </>
        )}
        {!past && <>
        <div className="mb-6 flex flex-wrap gap-3">
          <select aria-label="Grade" className={sel} value={grade} onChange={(e) => setGrade(e.target.value)}>
            <option value="all">All grades</option>{GRADES.map((g) => <option key={g}>{g}</option>)}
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
            <Link key={c.id} to={`/classes/${c.id}`} className="block overflow-hidden rounded-2xl border border-line bg-white transition hover:border-brand hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand" aria-label={`View details: ${c.courseTitle} — ${c.name}`}>
              <ClassCover src={c.imageUrl} alt="" />
              <div className="p-5">
              <p className="eyebrow !text-brand">{c.grade} · {c.mode}</p>
              <h2 className="mt-1 text-lg font-bold">{c.courseTitle}</h2>
              <p className="text-sm text-muted">{c.name}{c.location ? ` — ${c.location}` : ""}</p>
              <p className="mt-4 text-xl font-display font-extrabold">{formatLkr(c.monthlyFeeMinor)}<span className="text-sm font-normal text-muted"> / month</span></p>
              {isStudent && <div className="mt-3"><ClassAccessBadge access={access.get(c.id)} /></div>}
              <p className="mt-3 text-sm font-semibold text-brand">View details →</p>
              </div>
            </Link>
          ))}
        </div>
        </>}
      </Container>
    </>
  );
}
