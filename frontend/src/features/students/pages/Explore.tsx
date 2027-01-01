import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCatalogueTab } from "../../courses/components/CatalogueTabs";
import { useClasses } from "../../courses/catalogue";
import { formatLkr } from "../../../app/config/config";
import { useClassAccess } from "../../courses/classAccess";
import ClassCover from "../../../components/shared/ClassCover";
import ClassAccessBadge from "../../courses/components/ClassAccessBadge";
import SlipDialog, { type EnrollTarget } from "../../payments/SlipDialog";
import RecordingsList from "../../recordings/components/RecordingsList";
import { EmptyState, Loading } from "../../../components/shared/Section";

type ClassItem = EnrollTarget & { grade: string; mode: string; imageUrl: string | null };

export default function Explore() {
  const { past, tabs } = useCatalogueTab();
  const { items, error } = useClasses(!past);
  const [sel, setSel] = useState<ClassItem | null>(null);
  const [msg, setMsg] = useState("");
  const { access, refresh } = useClassAccess();

  return (
    <div className="max-w-4xl">
      <h1 className="page-title">Explore classes</h1>
      <p className="mt-1 text-sm text-muted">Select a class to see its details, schedule and your payment status.</p>
      <div className="mt-5">{tabs}</div>
      {!past && !items && <Loading />}
      {error && !past && <p className="mt-5 text-brand" role="alert">Could not load classes. Please try again.</p>}
      {past && <div className="mt-6"><RecordingsList /></div>}
      {!past && msg && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{msg}</p>}
      {!past && <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {!error && items?.length === 0 && <div className="sm:col-span-2"><EmptyState title="No classes available yet" text="Check back soon." /></div>}
        {items?.map((c) => {
          const a = access.get(c.id);
          const needsPayment = !a || a.status === "rejected" || a.status === "expired";
          return (
            <article key={c.id} className="overflow-hidden rounded-2xl border border-line bg-white">
              <Link to={`/classes/${c.id}`} className="block hover:opacity-95" aria-label={`View details: ${c.courseTitle} — ${c.name}`}>
                <ClassCover src={c.imageUrl} grade={c.grade} />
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
        <SlipDialog batch={sel} onClose={() => setSel(null)}
          onSubmitted={() => { setSel(null); setMsg("Slip submitted. Access starts only after an admin approves your payment."); refresh(); }} />
      )}
    </div>
  );
}
