export type AccessStatus = "active" | "upcoming" | "pending" | "rejected" | "expired";

export type ClassAccess = {
  batchId: string;
  status: AccessStatus;
  billingMonth: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  /** Admin's rejection reason, shown to the student so they can fix and resubmit. */
  reason: string | null;
};

type Enr = { batchId: string; billingMonth: string; startsAt: Date; expiresAt: Date };
type Pay = { batchId: string; billingMonth: string | null; status: string; createdAt: Date; reason: string | null };

/**
 * Per-class access state for one student. Priority:
 *   active/upcoming (paid, approved) > pending > rejected (latest slip) > expired.
 * Classes the student has never interacted with are omitted ("not enrolled").
 * Only an approved payment creates an enrollment, so "active" can never come from an unapproved slip.
 */
export function computeClassAccess(enrollments: Enr[], payments: Pay[], now = new Date()): ClassAccess[] {
  const ids = new Set([...enrollments.map((e) => e.batchId), ...payments.map((p) => p.batchId)]);
  const out: ClassAccess[] = [];

  for (const batchId of ids) {
    const enr = enrollments.filter((e) => e.batchId === batchId);
    const pay = payments.filter((p) => p.batchId === batchId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const current = enr.filter((e) => e.startsAt <= now && now < e.expiresAt).sort((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime())[0];
    const upcoming = enr.filter((e) => e.startsAt > now).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0];
    const pending = pay.find((p) => p.status === "pending");
    const latest = pay[0];

    const iso = (d: Date | undefined) => (d ? d.toISOString() : null);
    const base = { batchId, billingMonth: null as string | null, startsAt: null as string | null, expiresAt: null as string | null, reason: null as string | null };

    if (current) out.push({ ...base, status: "active", billingMonth: current.billingMonth, startsAt: iso(current.startsAt), expiresAt: iso(current.expiresAt) });
    else if (upcoming) out.push({ ...base, status: "upcoming", billingMonth: upcoming.billingMonth, startsAt: iso(upcoming.startsAt), expiresAt: iso(upcoming.expiresAt) });
    else if (pending) out.push({ ...base, status: "pending", billingMonth: pending.billingMonth });
    else if (latest?.status === "rejected") out.push({ ...base, status: "rejected", billingMonth: latest.billingMonth, reason: latest.reason });
    else if (enr.length) {
      const last = enr.sort((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime())[0];
      out.push({ ...base, status: "expired", billingMonth: last.billingMonth, expiresAt: iso(last.expiresAt) });
    }
  }
  return out;
}
