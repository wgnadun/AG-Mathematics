import { useEffect, useState } from "react";
import { api } from "../../../lib/api/client";
import { formatLkr } from "../../../app/config/config";
import { EmptyState, Loading } from "../../../components/shared/Section";
import Status from "../../../components/shared/Status";

type Payment = { id: string; type: string; billingMonth: string | null; amountMinor: number; status: string; createdAt: string; recordingTitle: string | null };

export default function Payments() {
  const [error, setError] = useState(false);
  const [rows, setRows] = useState<Payment[] | null>(null);
  useEffect(() => { api<{ data: Payment[] }>("/student/payments").then((r) => setRows(r.data)).catch(() => setError(true)); }, []);
  return (
    <div className="max-w-4xl">
      <h1 className="page-title">My payments</h1>
      <div className="mt-6 space-y-3">
        {error ? <p role="alert" className="text-brand">Could not load your payments. Please try again.</p> : !rows && <Loading />}
        {rows?.length === 0 && <EmptyState title="No payments yet" text="Your submitted slips and their approval status appear here." />}
        {rows?.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3 justify-between rounded-2xl border border-line bg-white p-4">
            <div>
              <p className="font-semibold">{p.type === "monthly" ? `Monthly class · ${p.billingMonth}` : `Past lesson · ${p.recordingTitle ?? "removed"}`} · {formatLkr(p.amountMinor)}</p>
              <p className="text-sm text-muted">{new Date(p.createdAt).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })}</p>
            </div>
            <Status value={p.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
