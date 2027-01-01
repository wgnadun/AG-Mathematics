import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, MapPin, Video } from "lucide-react";
import { formatLkr, isPagesPreview } from "../../../app/config/config";
import { demoClasses } from "../demoCatalogue";
import { useAuth } from "../../auth/auth";
import { fmtDate, useClassAccess } from "../classAccess";
import ClassCover from "../../../components/shared/ClassCover";
import ClassAccessBadge from "../components/ClassAccessBadge";
import EnrollDialog from "../../enrollments/components/EnrollDialog";
import JoinZoom from "../../live-classes/components/JoinZoom";
import { Container } from "../../../components/shared/Section";

type Detail = {
  id: string; name: string; grade: string; mode: "physical" | "online"; location: string | null;
  monthlyFeeMinor: number; capacity: number | null; courseTitle: string; courseDescription: string;
  imageUrl: string | null; schedules: { weekday: number; startTime: string; endTime: string }[];
};
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function ClassDetail() {
  const { id } = useParams();
  const { session, me } = useAuth();
  const { access, refresh, isStudent } = useClassAccess();
  const [c, setC] = useState<Detail | null | undefined>(undefined);
  const [enrolling, setEnrolling] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (isPagesPreview) return setC(demoClasses.find((item) => item.id === id) ?? null);
    setC(undefined);
    fetch(`/api/classes/${id}`).then((r) => (r.ok ? r.json() : null)).then(setC).catch(() => setC(null));
  }, [id]);

  if (c === undefined) return <Container><div className="h-64 animate-pulse rounded-xl bg-paper" /></Container>;
  if (c === null) return (
    <Container>
      <p className="font-semibold">This class could not be found.</p>
      <Link to="/classes" className="mt-3 inline-block font-semibold text-brand">← Back to classes</Link>
    </Container>
  );

  const a = access.get(c.id);
  const canPayAgain = !a || a.status === "rejected" || a.status === "expired";

  return (
    <Container>
      <Link to="/classes" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} />All classes</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="overflow-hidden rounded-xl border border-line"><ClassCover src={c.imageUrl} alt={c.courseTitle} priority /></div>
          <p className="mt-6 eyebrow !text-brand">{c.grade} · {c.mode}</p>
          <h1 className="page-title">{c.courseTitle}</h1>
          <p className="text-muted">{c.name}</p>
          {c.courseDescription && <p className="mt-4 whitespace-pre-line">{c.courseDescription}</p>}

          <h2 className="mt-8 flex items-center gap-2 font-bold"><CalendarDays size={18} aria-hidden />Weekly schedule <span className="text-xs font-normal text-muted">(Sri Lanka time)</span></h2>
          {c.schedules.length === 0
            ? <p className="mt-2 text-sm text-muted">The schedule will be announced soon.</p>
            : <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
                {c.schedules.map((s, i) => <li key={i} className="flex justify-between px-4 py-3 text-sm"><span className="font-semibold">{DAYS[s.weekday]}</span><span>{s.startTime} – {s.endTime}</span></li>)}
              </ul>}

          <p className="mt-6 flex items-center gap-2 text-sm text-muted">
            {c.mode === "online" ? <><Video size={16} aria-hidden />Online class on Zoom</> : <><MapPin size={16} aria-hidden />{c.location ?? "Venue to be announced"}</>}
          </p>
        </div>

        <aside className="h-fit rounded-xl border border-line bg-white p-6 lg:sticky lg:top-24">
          <p className="text-3xl font-display font-extrabold">{formatLkr(c.monthlyFeeMinor)}<span className="text-base font-normal text-muted"> / month</span></p>

          {isPagesPreview && <p className="mt-4 text-sm text-muted">Enrollment is unavailable in this preview.</p>}
          {!isPagesPreview && !session && (
            <>
              <p className="mt-4 text-sm text-muted">Log in to enroll and see your payment status.</p>
              <Link to="/login" className="mt-4 block h-12 rounded-full bg-brand text-center font-semibold leading-[3rem] text-white hover:bg-brand-hover">Log in to enroll</Link>
              <p className="mt-3 text-center text-sm text-muted">New here? <Link to="/register" className="font-semibold text-brand">Create an account</Link></p>
            </>
          )}

          {session && me?.role === "admin" && <p className="mt-4 rounded-lg bg-paper p-3 text-sm text-muted">You are viewing this class as an admin. Manage it under Admin → Classes.</p>}

          {isStudent && (
            <div className="mt-4">
              <p className="eyebrow">Your status</p>
              <div className="mt-2"><ClassAccessBadge access={a} /></div>

              {a?.status === "pending" && <p className="mt-3 text-sm text-muted">Your slip is waiting for admin approval. Access starts only after it is approved.</p>}
              {a?.status === "rejected" && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{a.reason ? `Reason: ${a.reason}. ` : ""}You can submit a new slip.</p>}
              {a?.status === "upcoming" && <p className="mt-3 text-sm text-muted">You have paid for {a.billingMonth}. The Zoom link becomes available when it starts.</p>}

              {/* Zoom link: only for an approved, currently valid enrollment in an online class. The server re-checks. */}
              {a?.status === "active" && c.mode === "online" && (
                <div className="mt-4 rounded-lg bg-paper p-4">
                  <p className="text-sm font-semibold">Your class is online</p>
                  <JoinZoom batchId={c.id} />
                </div>
              )}
              {a?.status === "active" && c.mode === "physical" && <p className="mt-3 text-sm text-muted">Attend at: {c.location ?? "the class venue"}.</p>}

              {notice && <p role="status" className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

              {canPayAgain && (
                <button onClick={() => { setNotice(""); setEnrolling(true); }} className="mt-4 h-12 w-full rounded-full bg-brand font-semibold text-white hover:bg-brand-hover">
                  {a?.status === "expired" ? "Renew" : a?.status === "rejected" ? "Submit a new slip" : "Enroll"}
                </button>
              )}
              {a?.status === "active" && a.expiresAt && <p className="mt-2 text-xs text-muted">Access until {fmtDate(a.expiresAt)}.</p>}
            </div>
          )}
        </aside>
      </div>

      {enrolling && (
        <EnrollDialog
          batch={{ id: c.id, name: c.name, courseTitle: c.courseTitle, monthlyFeeMinor: c.monthlyFeeMinor }}
          onClose={() => setEnrolling(false)}
          onSubmitted={() => { setEnrolling(false); setNotice("Slip submitted. Access starts only after an admin approves your payment."); refresh(); }}
        />
      )}
    </Container>
  );
}
