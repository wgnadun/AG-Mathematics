import { useCallback, useEffect, useState } from "react";
import { api } from "../../lib/api/client";
import { useAuth } from "../auth/auth";

export type AccessStatus = "active" | "upcoming" | "pending" | "rejected" | "expired";
export type ClassAccess = {
  batchId: string; status: AccessStatus; billingMonth: string | null;
  startsAt: string | null; expiresAt: string | null; reason: string | null;
};

/**
 * The signed-in student's payment/access state per class (from the server).
 * Missing key = not enrolled. Visitors and admins get an empty map.
 */
export function useClassAccess() {
  const { me } = useAuth();
  const [map, setMap] = useState<Map<string, ClassAccess>>(new Map());
  const [loading, setLoading] = useState(false);
  const isStudent = me?.role === "student";

  const refresh = useCallback(() => {
    if (!isStudent) { setMap(new Map()); return; }
    setLoading(true);
    api<{ data: ClassAccess[] }>("/student/class-status")
      .then((r) => setMap(new Map(r.data.map((a) => [a.batchId, a]))))
      .catch(() => setMap(new Map()))
      .finally(() => setLoading(false));
  }, [isStudent]);

  useEffect(refresh, [refresh]);
  return { access: map, loading, refresh, isStudent };
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-LK", { timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric" });
export { fmtDate };
