import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../../lib/api/client";
import { useAuth } from "../../auth/auth";
import { EmptyState, Loading } from "../../../components/shared/Section";
import Status from "../../../components/shared/Status";
import JoinZoom from "../../live-classes/components/JoinZoom";

type Enrollment = { id: string; batchId: string; mode: string; hasZoom: boolean; courseTitle: string; batchName: string; billingMonth: string; expiresAt: string };
type Payment = { id: string; status: string };

export default function Dashboard() {
  const { session } = useAuth();
  const [error, setError] = useState(false);
  const [enr, setEnr] = useState<Enrollment[] | null>(null);
  const [pending, setPending] = useState<number>();
  const name = (session?.user.user_metadata?.full_name as string | undefined)?.split(" ")[0];

  useEffect(() => {
    api<{ data: Enrollment[] }>("/student/enrollments").then((r) => setEnr(r.data)).catch(() => setError(true));
    api<{ data: Payment[] }>("/student/payments").then((r) => setPending(r.data.filter((p) => p.status === "pending").length)).catch(() => {});
  }, []);

  return (
    <div className="max-w-4xl">
      <h1 className="page-title">Hello{name ? `, ${name}` : ""}</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-5"><p className="text-sm text-muted">Active classes</p><p className="text-3xl font-display font-extrabold">{enr?.length ?? "–"}</p></div>
        <div className="rounded-2xl border border-line bg-white p-5"><p className="text-sm text-muted">Payments awaiting approval</p><p className="text-3xl font-display font-extrabold">{pending ?? '–'}</p></div>
      </div>
      <h2 className="mt-8 font-bold">My classes</h2>
      <div className="mt-3 space-y-3">
        {error ? <p role="alert" className="text-brand">Could not load your classes. Please try again.</p> : !enr && <Loading />}
        {enr?.length === 0 && (
          <EmptyState title="You are not enrolled in any class" text="Explore classes and submit your payment slip to get started." />
        )}
        {enr?.map((e) => (
          <div key={e.id} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="font-semibold">{e.courseTitle} — {e.batchName}</p><p className="text-sm text-muted">{e.billingMonth} · until {new Date(e.expiresAt).toLocaleDateString("en-LK", { timeZone: "Asia/Colombo" })}</p></div>
              <Status value="active" />
            </div>
            {e.mode === "online" && (e.hasZoom ? <JoinZoom batchId={e.batchId} /> : <p className="mt-3 text-sm text-muted">Online class · Zoom link will be added soon.</p>)}
          </div>
        ))}
      </div>
      <Link to="/student/classes" className="mt-6 inline-block rounded-full bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-hover">Explore classes</Link>
    </div>
  );
}
