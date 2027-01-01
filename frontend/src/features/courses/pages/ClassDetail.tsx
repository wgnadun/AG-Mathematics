import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Video } from "lucide-react";
import { formatLkr, isPagesPreview } from "../../../app/config/config";
import { useClassDetail } from "../catalogue";
import WeeklySchedule from "../components/WeeklySchedule";
import { useAuth } from "../../auth/auth";
import { fmtDate, useClassAccess } from "../classAccess";
import ClassCover from "../../../components/shared/ClassCover";
import ClassAccessBadge from "../components/ClassAccessBadge";
import SlipDialog from "../../payments/SlipDialog";
import JoinZoom from "../../live-classes/components/JoinZoom";
import { Container, Loading } from "../../../components/shared/Section";

export default function ClassDetail() {
  const { id } = useParams();
  const { session, me } = useAuth();
  const { access, refresh, isStudent } = useClassAccess();
  const c = useClassDetail(id);
  const [enrolling, setEnrolling] = useState(false);
  const [notice, setNotice] = useState("");

  if (c === undefined) return <Container><Loading /></Container>;
  if (c === null) return (
    <Container>
      <h1 className="page-title">Class unavailable</h1>
      <p className="mt-3 text-muted">This class could not be loaded. Please try again or browse other classes.</p>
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
          <div className="overflow-hidden rounded-xl border border-line"><ClassCover src={c.imageUrl} alt={c.courseTitle} grade={c.grade} priority /></div>
          <p className="mt-6 eyebrow !text-brand">{c.grade} · {c.mode}</p>
          <h1 className="page-title mt-2 mb-2">{c.courseTitle}</h1>
          <p className="text-muted">{c.name}</p>
          {c.courseDescription && <p className="mt-4 whitespace-pre-line">{c.courseDescription}</p>}

          <WeeklySchedule slots={c.schedules} />

          <p className="mt-6 flex items-center gap-2 text-sm text-muted">
            {c.mode === "online" ? <><Video size={16} aria-hidden />Online class on Zoom</> : <><MapPin size={16} aria-hidden />{c.location ?? "Venue to be announced"}</>}
          </p>
        </div>

        <aside className="panel h-fit p-6 lg:sticky lg:top-24">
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
        <SlipDialog
          batch={{ id: c.id, name: c.name, courseTitle: c.courseTitle, monthlyFeeMinor: c.monthlyFeeMinor }}
          onClose={() => setEnrolling(false)}
          onSubmitted={() => { setEnrolling(false); setNotice("Slip submitted. Access starts only after an admin approves your payment."); refresh(); }}
        />
      )}
    </Container>
  );
}
