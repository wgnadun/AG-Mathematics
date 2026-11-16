import { and, eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { schema } from "../../db/client";

const { paymentSubmissions: pay, paymentReviews, enrollments, videoEntitlements, auditLogs } = schema;

export type ReviewResult = { ok: true } | { ok: false; reason: "not_found" | "already_reviewed" };

/** Last instant of the billing month in Asia/Colombo (UTC+05:30, no DST). */
export function monthWindow(billingMonth: string) {
  const [y, m] = billingMonth.split("-").map(Number);
  const offset = 5.5 * 3600_000;
  const startsAt = new Date(Date.UTC(y, m - 1, 1) - offset);
  const expiresAt = new Date(Date.UTC(y, m, 1) - offset);
  return { startsAt, expiresAt };
}

/**
 * Atomic review. The conditional UPDATE ... WHERE status='pending' guarantees a
 * payment is decided once: a duplicate/concurrent approval updates 0 rows and
 * creates no second entitlement.
 */
export async function reviewPayment(
  db: Db,
  input: { paymentId: string; adminId: string; decision: "approved" | "rejected"; reason?: string },
): Promise<ReviewResult> {
  return db.transaction(async (tx) => {
    const [p] = await tx
      .update(pay)
      .set({ status: input.decision })
      .where(and(eq(pay.id, input.paymentId), eq(pay.status, "pending")))
      .returning();
    if (!p) {
      const [exists] = await tx.select({ id: pay.id }).from(pay).where(eq(pay.id, input.paymentId));
      return { ok: false, reason: exists ? "already_reviewed" : "not_found" } as const;
    }

    await tx.insert(paymentReviews).values({
      paymentId: p.id, adminId: input.adminId, decision: input.decision, reason: input.reason,
    });

    if (input.decision === "approved") {
      if (p.type === "monthly" && p.batchId && p.billingMonth) {
        await tx.insert(enrollments).values({
          studentId: p.studentId, batchId: p.batchId, billingMonth: p.billingMonth,
          ...monthWindow(p.billingMonth), sourcePaymentId: p.id,
        });
      } else if (p.type === "recording" && p.recordingId) {
        await tx.insert(videoEntitlements).values({
          studentId: p.studentId, recordingId: p.recordingId, sourcePaymentId: p.id,
        });
      }
    }

    await tx.insert(auditLogs).values({
      actorId: input.adminId, action: `payment.${input.decision}`, entity: "payment_submission",
      entityId: p.id, meta: { reason: input.reason ?? null, amountMinor: p.amountMinor },
    });
    return { ok: true } as const;
  });
}
