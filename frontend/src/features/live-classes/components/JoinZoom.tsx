import { useState } from "react";
import { Video } from "lucide-react";
import { api, ApiError } from "../../../lib/api/client";

/**
 * Fetches the Zoom link from the API at click time (the server re-checks the enrollment),
 * so the link is never shipped in the page data or shown unless the student is eligible.
 */
export default function JoinZoom({ batchId }: { batchId: string }) {
  const [busy, setBusy] = useState(false);
  const [passcode, setPasscode] = useState<string | null>(null);
  const [error, setError] = useState("");

  const join = async () => {
    setBusy(true); setError(""); setPasscode(null);
    try {
      const r = await api<{ joinUrl: string; passcode: string | null }>(`/student/classes/${batchId}/zoom`);
      setPasscode(r.passcode);
      window.open(r.joinUrl, "_blank", "noopener,noreferrer");
    } catch (e) {
      const code = (e as ApiError).code;
      setError(code === "not_enrolled" ? "Your enrollment for this class is not active." : code === "no_zoom_link" ? "The Zoom link has not been added yet. Please check back soon." : "Could not get the Zoom link. Please try again.");
    } finally { setBusy(false); }
  };

  return (
    <div className="mt-3">
      <button onClick={join} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-4 font-semibold text-white hover:bg-brand-hover disabled:opacity-60">
        <Video size={18} />{busy ? "Opening…" : "Join class on Zoom"}
      </button>
      {passcode && <p className="mt-2 text-sm">Passcode: <strong className="select-all rounded bg-paper px-2 py-0.5">{passcode}</strong></p>}
      {error && <p role="alert" className="mt-2 text-sm text-brand">{error}</p>}
    </div>
  );
}
