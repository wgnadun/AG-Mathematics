import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { api, ApiError } from "../../../lib/api/client";
import { formatLkr } from "../../../app/config/config";

export type EnrollTarget = { id: string; name: string; courseTitle: string; monthlyFeeMinor: number };

const errors: Record<string, string> = {
  already_enrolled: "You already have access for that month.",
  already_pending: "You already have a pending payment for this class and month.",
  too_large: "File is too large (max 5 MB).",
  bad_type: "Only JPG, PNG, WebP or PDF files are allowed.",
  empty: "The file is empty.",
  invalid_month: "Choose the current or next month.",
};

export function billingMonths() {
  const d = new Date(Date.now() + 5.5 * 3600_000); // Asia/Colombo
  const f = (m: number) => `${d.getUTCFullYear() + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
  return [f(d.getUTCMonth()), f(d.getUTCMonth() + 1)];
}

/** Payment-slip upload dialog. Submitting never grants access — an admin must approve first. */
export default function EnrollDialog({ batch, onClose, onSubmitted }: { batch: EnrollTarget; onClose: () => void; onSubmitted: () => void }) {
  const [month, setMonth] = useState(billingMonths()[0]);
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); };
    document.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [busy, onClose]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true); setErr("");
    const fd = new FormData();
    fd.set("meta", JSON.stringify({ type: "monthly", batchId: batch.id, billingMonth: month }));
    fd.set("slip", file);
    try {
      await api("/student/payments", { method: "POST", body: fd });
      onSubmitted();
    } catch (x) {
      setErr(errors[(x as ApiError).code] ?? "Could not submit. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="enroll-title"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="enroll-title" className="text-lg font-display font-extrabold">Enroll in class</h2>
            <p className="mt-1 text-sm text-muted">{batch.courseTitle} — {batch.name}</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-paper"><X size={20} /></button>
        </div>

        <div className="mt-4 rounded-lg bg-paper p-4 text-sm">
          <p className="flex justify-between"><span className="text-muted">Monthly fee</span><strong>{formatLkr(batch.monthlyFeeMinor)}</strong></p>
          <p className="mt-2 text-muted">Bank transfer details will be shown here once provided by the administrator. Pay first, then upload your slip below.</p>
        </div>

        <label htmlFor="month" className="mt-4 block text-sm font-semibold">Billing month</label>
        <select id="month" value={month} onChange={(e) => setMonth(e.target.value)} className="mt-1 h-12 w-full rounded-lg border border-line px-3">
          {billingMonths().map((m) => <option key={m}>{m}</option>)}
        </select>

        <label htmlFor="slip" className="mt-4 block text-sm font-semibold">Payment slip</label>
        <p className="text-xs text-muted">JPG, PNG, WebP or PDF · max 5 MB</p>
        <input id="slip" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="mt-2 block w-full rounded-lg border border-dashed border-line p-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-ink file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white" />
        {file && <p className="mt-1 truncate text-xs text-muted">Selected: {file.name}</p>}

        {err && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p>}

        <div className="mt-6 flex gap-3">
          <button disabled={busy || !file} className="h-12 flex-1 rounded-full bg-brand font-semibold text-white hover:bg-brand-hover disabled:opacity-60">{busy ? "Uploading…" : "Submit slip"}</button>
          <button type="button" onClick={onClose} disabled={busy} className="h-12 rounded-full border border-line px-5 font-semibold">Cancel</button>
        </div>
      </form>
    </div>
  );
}
