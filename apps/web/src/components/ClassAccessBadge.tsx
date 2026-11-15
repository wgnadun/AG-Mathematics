import { CheckCircle2, Clock, RotateCcw, XCircle } from "lucide-react";
import { fmtDate, type ClassAccess } from "../lib/classAccess";

/** "Paid / Pending / Rejected / Expired / Not enrolled" pill for a class. */
export default function ClassAccessBadge({ access }: { access?: ClassAccess }) {
  const base = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold";
  if (!access) return <span className={`${base} bg-gray-100 text-gray-700`}>Not enrolled</span>;
  switch (access.status) {
    case "active":
      return <span className={`${base} bg-green-100 text-green-800`}><CheckCircle2 size={14} aria-hidden />Paid · Active{access.expiresAt ? ` until ${fmtDate(access.expiresAt)}` : ""}</span>;
    case "upcoming":
      return <span className={`${base} bg-green-100 text-green-800`}><CheckCircle2 size={14} aria-hidden />Paid · Starts {access.startsAt ? fmtDate(access.startsAt) : "soon"}</span>;
    case "pending":
      return <span className={`${base} bg-amber-100 text-amber-800`}><Clock size={14} aria-hidden />Payment pending approval</span>;
    case "rejected":
      return <span className={`${base} bg-red-100 text-red-800`}><XCircle size={14} aria-hidden />Payment rejected</span>;
    case "expired":
      return <span className={`${base} bg-gray-200 text-gray-700`}><RotateCcw size={14} aria-hidden />Expired · renew to continue</span>;
  }
}
