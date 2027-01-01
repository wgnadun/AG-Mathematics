import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useClasses } from "../catalogue";
import { useCatalogueTab } from "../components/CatalogueTabs";
import { Container, EmptyState, Loading, PageHeader } from "../../../components/shared/Section";
import { GRADES } from "@ag/shared";
import { formatLkr } from "../../../app/config/config";
import ClassCover from "../../../components/shared/ClassCover";
import ClassAccessBadge from "../components/ClassAccessBadge";
import { useClassAccess } from "../classAccess";
import RecordingsList from "../../recordings/components/RecordingsList";

export default function Classes() {
  const { past, tabs } = useCatalogueTab();
  const { items, error } = useClasses(!past);
  const [grade, setGrade] = useState("all");
  const [mode, setMode] = useState("all");
  const { access, isStudent } = useClassAccess();
  const shown = (items ?? []).filter((i) => (grade === "all" || i.grade === grade) && (mode === "all" || i.mode === mode));
  const sel = "h-11 rounded-lg border border-line bg-white px-3 text-sm";

  return (
    <>
      <PageHeader title="Classes" subtitle="Find a class for your grade or catch up with a recorded lesson." />
      <Container>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          {tabs}
          <div className="flex max-w-full flex-wrap items-center gap-2">
            <select aria-label="Grade" className={sel} value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="all">All grades</option>{GRADES.map((g) => <option key={g}>{g}</option>)}
            </select>
            {!past && <select aria-label="Class mode" className={sel} value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="all">All formats</option><option value="physical">In-person</option><option value="online">Online</option>
            </select>}
          </div>
        </div>
        {past ? <RecordingsList grade={grade} /> : <>
          {items === null && <Loading />}
          {error && <EmptyState title="Classes are unavailable right now" text="The server could not be reached. Please try again shortly." />}
          {items && !error && shown.length === 0 && (items.length ?
            <EmptyState title="No matching classes" text="Try another grade or class format.">
              <button className="pill pill-outline mt-5" onClick={() => { setGrade("all"); setMode("all"); }}>Clear filters</button>
            </EmptyState> : <EmptyState title="No classes published yet" text="Check back soon." />)}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((c, index) => (
              <Link key={c.id} to={`/classes/${c.id}`} className="panel course-card flex flex-col overflow-hidden" aria-label={`View details: ${c.courseTitle} — ${c.name}`}>
                <ClassCover src={c.imageUrl} grade={c.grade} priority={index < 2} />
                <div className="flex flex-1 flex-col p-5">
                  <p className="eyebrow !text-brand">{c.grade} · {c.mode}</p>
                  <h2 className="mt-1 text-lg font-bold">{c.courseTitle}</h2>
                  <p className="text-sm text-muted">{c.name}{c.location ? ` — ${c.location}` : ""}</p>
                  <p className="mt-auto pt-5 text-xl font-display font-extrabold">{formatLkr(c.monthlyFeeMinor)}<span className="text-sm font-normal text-muted"> / month</span></p>
                  {isStudent && <div className="mt-3"><ClassAccessBadge access={access.get(c.id)} /></div>}
                  <p className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm font-semibold text-brand">View details <ArrowUpRight size={17} /></p>
                </div>
              </Link>
            ))}
          </div>
        </>}
      </Container>
    </>
  );
}
