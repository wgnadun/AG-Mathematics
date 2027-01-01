import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../../lib/api/client";
import { formatLkr } from "../../../app/config/config";
import { useClassAccess } from "../../courses/classAccess";
import ClassCover from "../../../components/shared/ClassCover";
import ClassAccessBadge from "../../courses/components/ClassAccessBadge";
import EnrollDialog, { type EnrollTarget } from "../../enrollments/components/EnrollDialog";
import RecordingsList from "../../recordings/components/RecordingsList";
import { EmptyState } from "../../../components/shared/Section";

type ClassItem = EnrollTarget & { grade: string; mode: string; imageUrl: string | null };

export default function Explore() {
  const [items, setItems] = useState<ClassItem[] | null>(null);
  const [sel, setSel] = useState<ClassItem | null>(null);
  const [msg, setMsg] = useState("");
  const { access, refresh } = useClassAccess();
  const [params, setParams] = useSearchParams();
  const past = params.get("tab") === "past";
  const tab = (on: boolean) => `h-11 rounded-lg px-5 text-sm font-semibold ${on ? "bg-ink text-white" : "bg-white"}`;

  useEffect(() => { api<{ data: ClassItem[] }>("/classes").then((r) => setItems(r.data)).catch(() => setItems([])); }, []);

  return (
    <div className="max-w-4xl">
      <h1 className="page-title">Explore classes</h1>
      <p className="mt-1 text-sm text-muted">Select a class to see its details, schedule and your payment status.</p>
      <div className="mt-4 flex gap-2" role="tablist" aria-label="Class categories">
        <button role="tab" aria-selected={!past} onClick={() => setParams({})} className={tab(!past)}>Current classes</button>
        <button role="tab" aria-selected={past} onClick={() => setParams({ tab: "past" })} className={tab(past)}>Past lessons</button>
      </div>
      {past && <div className="mt-6"><RecordingsList /></div>}
      {!past && msg && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{msg}</p>}
      {!past && <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {items?.length === 0 && <div className="sm:col-span-2"><EmptyState title="No classes available yet" text="Check back soon." /></div>}
        {items?.map((c) => {
          const a = access.get(c.id);
          const needsPayment = !a || a.status === "rejected" || a.status === "expired";
          return (
            <article key={c.id} className="overflow-hidden rounded-2xl border border-line bg-white">
              <Link to={`/classes/${c.id}`} className="block hover:opacity-95" aria-label={`View details: ${c.courseTitle} — ${c.name}`}>
                <ClassCover src={c.imageUrl} alt="" />
                <div className="px-5 pt-5">
                  <p className="eyebrow !text-brand">{c.grade} · {c.mode}</p>
                  <h2 className="font-bold">{c.courseTitle} — {c.name}</h2>
                  <p className="mt-2 text-xl font-display font-extrabold">{formatLkr(c.monthlyFeeMinor)}<span className="text-sm font-normal text-muted"> / month</span></p>
                </div>
              </Link>
              <div className="flex flex-wrap items-center gap-3 p-5 pt-3">
                <ClassAccessBadge access={a} />
                <Link to={`/classes/${c.id}`} className="ml-auto h-11 rounded-full border border-line px-4 text-sm font-semibold leading-[2.75rem]">View details</Link>
                {needsPayment && <button onClick={() => { setSel(c); setMsg(""); }} className="h-11 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover">{a?.status === "expired" ? "Renew" : "Enroll"}</button>}
              </div>
            </article>
          );
        })}
      </div>}

      {sel && (
        <EnrollDialog batch={sel} onClose={() => setSel(null)}
          onSubmitted={() => { setSel(null); setMsg("Slip submitted. Access starts only after an admin approves your payment."); refresh(); }} />
      )}
    </div>
  );
}
