import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { api, ApiError } from "../../lib/api/client";
import { formatLkr } from "../../app/config/config";
import Dialog from "../../components/shared/Dialog";

export type BuyTarget = { id: string; title: string; priceMinor: number };
export type EnrollTarget = { id: string; name: string; courseTitle: string; monthlyFeeMinor: number };

const errors: Record<string, string> = {
  already_enrolled: "You already have access for that month.",
  already_owned: "You already have access to this lesson.",
  already_pending: "You already have a pending payment for this item.",
  too_large: "File is too large (max 5 MB).",
  bad_type: "Only JPG, PNG, WebP or PDF files are allowed.",
  empty: "The file is empty.",
  invalid_month: "Choose the current or next month.",
};

function billingMonths() {
  const d = new Date(Date.now() + 5.5 * 3600_000); // Asia/Colombo
  const f = (m: number) => `${d.getUTCFullYear() + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
  return [f(d.getUTCMonth()), f(d.getUTCMonth() + 1)];
}

/** Payment-slip upload dialog. Submitting never grants access — an admin must approve first. */
type Props = {
  onClose: () => void;
  onSubmitted: () => void;
} & ({ batch: EnrollTarget; rec?: never } | { rec: BuyTarget; batch?: never });

export default function SlipDialog({ batch, rec, onClose, onSubmitted }: Props) {
  const [month, setMonth] = useState(() => billingMonths()[0]);
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file || busy) return;
    if (!file.size) return setErr(errors.empty);
    if (file.size > 5 * 1024 * 1024) return setErr(errors.too_large);
    setBusy(true); setErr("");
    const fd = new FormData();
    fd.set("meta", JSON.stringify(batch
      ? { type: "monthly", batchId: batch.id, billingMonth: month }
      : { type: "recording", recordingId: rec.id }));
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
    <Dialog labelledBy="payment-title" busy={busy} onClose={onClose}>
      <form onSubmit={submit} className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="payment-title" className="text-lg font-display font-extrabold">{batch ? "Enroll in class" : "Buy lesson"}</h2>
            <p className="mt-1 text-sm text-muted">{batch ? batch.courseTitle + " — " + batch.name : rec.title}</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-paper"><X size={20} /></button>
        </div>

        <div className="mt-4 rounded-lg bg-paper p-4 text-sm">
          <p className="flex justify-between"><span className="text-muted">{batch ? "Monthly fee" : "Price"}</span><strong>{formatLkr(batch ? batch.monthlyFeeMinor : rec.priceMinor)}</strong></p>
          <p className="mt-2 text-muted">Confirm bank details with the administrator before you transfer funds. Upload your slip for approval to get access.</p>
        </div>

        {batch && <>
          <label htmlFor="month" className="mt-4 block text-sm font-semibold">Billing month</label>
          <select id="month" value={month} disabled={busy} onChange={(e) => setMonth(e.target.value)} className="field mt-1">
            {billingMonths().map((m) => <option key={m}>{m}</option>)}
          </select>
        </>}

        <label htmlFor="slip" className="mt-4 block text-sm font-semibold">Payment slip</label>
        <p id="formats" className="text-xs text-muted">JPG, PNG, WebP or PDF · max 5 MB</p>
        <input id="slip" type="file" disabled={busy} required aria-describedby="formats" accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(e) => { setErr(""); setFile(e.target.files?.[0] ?? null); }}
          className="mt-2 block w-full rounded-lg border border-dashed border-line p-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-ink file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white" />
        {file && <p className="mt-1 truncate text-xs text-muted">Selected: {file.name}</p>}

        {err && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p>}

        <div className="mt-6 flex gap-3">
          <button disabled={busy || !file} className="h-12 flex-1 rounded-full bg-brand font-semibold text-white hover:bg-brand-hover disabled:opacity-60">{busy ? "Uploading…" : "Submit slip"}</button>
          <button type="button" onClick={onClose} disabled={busy} className="h-12 rounded-full border border-line px-5 font-semibold">Cancel</button>
        </div>
      </form>
    </Dialog>
  );
}
