import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PlayCircle } from "lucide-react";
import { api } from "../../../lib/api/client";
import { formatLkr, isPagesPreview } from "../../../app/config/config";
import { demoRecordings } from "../../courses/demoCatalogue";
import { useAuth } from "../../auth/auth";
import { EmptyState } from "../../../components/shared/Section";
import BuyRecordingDialog, { type BuyTarget } from "./BuyRecordingDialog";

type Recording = {
  id: string; title: string; topic: string | null; recordedOn: string | null; priceMinor: number;
  grade: string | null; courseTitle: string | null;
};
type Access = { recordingId: string; status: "owned" | "pending" | "rejected"; reason: string | null };

/** "Past lessons" catalogue. Visitors see it; students can buy and watch; the video id never appears here. */
export default function RecordingsList({ grade = "all" }: { grade?: string }) {
  const { me } = useAuth();
  const isStudent = me?.role === "student";
  const [items, setItems] = useState<Recording[] | null>(null);
  const [error, setError] = useState(false);
  const [access, setAccess] = useState<Map<string, Access>>(new Map());
  const [buying, setBuying] = useState<BuyTarget | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (isPagesPreview) return setItems(demoRecordings);
    fetch("/api/recordings")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setItems(j.data))
      .catch(() => { setError(true); setItems([]); });
  }, []);

  const refresh = useCallback(() => {
    if (!isStudent) { setAccess(new Map()); return; }
    api<{ data: Access[] }>("/student/recordings/access")
      .then((r) => setAccess(new Map(r.data.map((a) => [a.recordingId, a]))))
      .catch(() => setAccess(new Map()));
  }, [isStudent]);
  useEffect(refresh, [refresh]);

  const shown = (items ?? []).filter((r) => grade === "all" || !r.grade || r.grade === grade);

  return (
    <>
      {notice && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {items === null && <div className="h-32 animate-pulse rounded-xl bg-paper" />}
      {error && <EmptyState title="Past lessons are unavailable right now" text="The server could not be reached. Please try again shortly." />}
      {items && !error && shown.length === 0 && <EmptyState title="No past lessons yet" text="Recorded lessons will appear here." />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((r) => {
          const a = access.get(r.id);
          return (
            <article key={r.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
              <div className="grid aspect-video place-items-center bg-ink text-white/80"><PlayCircle size={40} aria-hidden /></div>
              <div className="flex flex-1 flex-col p-5">
                <p className="eyebrow !text-brand">
                  {[r.grade, r.courseTitle].filter(Boolean).join(" · ") || "Past lesson"}
                </p>
                <h2 className="mt-1 text-lg font-bold">{r.title}</h2>
                {r.topic && <p className="text-sm text-muted">{r.topic}</p>}
                {r.recordedOn && <p className="mt-1 text-xs text-muted">{new Date(r.recordedOn).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" })}</p>}
                <p className="mt-4 text-xl font-display font-extrabold">{formatLkr(r.priceMinor)}</p>

                <div className="mt-3 space-y-2">
                  {!isPagesPreview && !me && <Link to="/login" className="block h-11 rounded-full bg-brand text-center text-sm font-semibold leading-[2.75rem] text-white hover:bg-brand-hover">Log in to buy</Link>}
                  {me?.role === "admin" && <p className="text-sm text-muted">Manage under Admin → Past lessons.</p>}
                  {isStudent && a?.status === "owned" && (
                    <Link to={`/student/recordings/${r.id}`} className="block h-11 rounded-full bg-brand text-center text-sm font-semibold leading-[2.75rem] text-white hover:bg-brand-hover">Watch now</Link>
                  )}
                  {isStudent && a?.status === "pending" && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Payment pending admin approval.</p>}
                  {isStudent && a?.status === "rejected" && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{a.reason ? `Rejected: ${a.reason}. ` : "Payment rejected. "}You can submit a new slip.</p>}
                  {isStudent && (!a || a.status === "rejected") && (
                    <button onClick={() => { setNotice(""); setBuying({ id: r.id, title: r.title, priceMinor: r.priceMinor }); }}
                      className="h-11 w-full rounded-full bg-brand text-sm font-semibold text-white hover:bg-brand-hover">{a ? "Submit a new slip" : "Buy lesson"}</button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {buying && (
        <BuyRecordingDialog rec={buying} onClose={() => setBuying(null)}
          onSubmitted={() => { setBuying(null); setNotice("Slip submitted. You can watch the lesson after an admin approves your payment."); refresh(); }} />
      )}
    </>
  );
}
