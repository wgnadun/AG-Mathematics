import { useCallback, useEffect, useState } from "react";
import { api, apiBlob, ApiError } from "../../../lib/api/client";
import { formatLkr } from "../../../app/config/config";
import { EmptyState } from "../../../components/shared/Section";
import Status from "../../../components/shared/Status";

type Row = { id: string; type: string; billingMonth: string | null; amountMinor: number; status: string; createdAt: string; studentName: string | null; studentEmail: string; recordingTitle: string | null };

export default function AdminPayments() {
  const [status, setStatus] = useState("pending");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    setRows(null);
    api<{ data: Row[] }>(`/admin/payments?status=${status}`).then((r) => setRows(r.data)).catch(() => { setRows([]); setErr("Could not load payments."); });
  }, [status]);
  useEffect(load, [load]);

  const viewSlip = async (id: string) => {
    try { window.open(URL.createObjectURL(await apiBlob(`/admin/payments/${id}/slip`)), "_blank", "noopener"); }
    catch { setErr("Could not open the slip."); }
  };

  const review = async (id: string, decision: "approved" | "rejected") => {
    let reason: string | undefined;
    if (decision === "rejected") { reason = prompt("Reason for rejection?")?.trim(); if (!reason) return; }
    else if (!confirm("Approve this payment and grant access?")) return;
    setErr("");
    try { await api(`/admin/payments/${id}/review`, { method: "POST", body: JSON.stringify({ decision, reason }) }); load(); }
    catch (e) { setErr((e as ApiError).code === "already_reviewed" ? "This payment was already reviewed." : "Action failed."); load(); }
  };

  return (
    <div className="max-w-5xl">
      <h1 className="page-title">Payments</h1>
      <div className="mt-4 flex flex-wrap gap-1 sm:gap-2" role="group" aria-label="Payment status">
        {["pending", "approved", "rejected"].map((s) => (
          <button key={s} aria-pressed={status === s} onClick={() => setStatus(s)} className={`h-11 rounded-lg px-2 text-sm font-semibold capitalize sm:px-4 ${status === s ? "bg-ink text-white" : "bg-white"}`}>{s}</button>
        ))}
      </div>
      {err && <p role="alert" className="mt-4 text-sm text-brand">{err}</p>}
      <div className="mt-6 space-y-3">
        {rows?.length === 0 && <EmptyState title={`No ${status} payments`} text="Nothing to review here." />}
        {rows?.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
            <div>
              <p className="font-semibold">{p.studentName ?? "Unnamed student"} <span className="font-normal text-muted">· {p.studentEmail}</span></p>
              <p className="text-sm text-muted">{p.type === "monthly" ? `Monthly · ${p.billingMonth}` : `Past lesson · ${p.recordingTitle ?? "removed"}`} · {formatLkr(p.amountMinor)} · {new Date(p.createdAt).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })}</p>
            </div>
            <div className="grid w-full grid-cols-2 items-center justify-items-stretch gap-2 text-center sm:flex sm:w-auto">
              <Status value={p.status} />
              <button onClick={() => viewSlip(p.id)} className="h-10 rounded-full border border-line px-3 text-sm font-semibold">View slip</button>
              {p.status === "pending" && (<>
                <button onClick={() => review(p.id, "approved")} className="h-10 rounded-full bg-green-700 px-3 text-sm font-semibold text-white">Approve</button>
                <button onClick={() => review(p.id, "rejected")} className="h-10 rounded-full bg-brand px-3 text-sm font-semibold text-white">Reject</button>
              </>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
