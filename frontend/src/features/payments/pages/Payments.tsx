import { useEffect, useState } from "react";
import { api } from "../../../lib/api/client";
import { formatLkr } from "../../../app/config/config";
import { EmptyState } from "../../../components/shared/Section";
import Status from "../../../components/shared/Status";

type Payment = { id: string; type: string; billingMonth: string | null; amountMinor: number; status: string; createdAt: string; recordingTitle: string | null };

export default function Payments() {
  const [rows, setRows] = useState<Payment[] | null>(null);
  useEffect(() => { api<{ data: Payment[] }>("/student/payments").then((r) => setRows(r.data)).catch(() => setRows([])); }, []);
  return (
    <div className="max-w-4xl">
      <h1 className="page-title">My payments</h1>
      <div className="mt-6 space-y-3">
        {rows?.length === 0 && <EmptyState title="No payments yet" text="Your submitted slips and their approval status appear here." />}
        {rows?.map((p) => (
          <div key={p.id} className="flex items-center justify-between rounded-2xl border border-line bg-white p-4">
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
