import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { createDb } from "../db/client";
import { reviewPayment } from "../services/payments";

export const adminRoutes = new Hono<AppEnv>();
adminRoutes.use("*", requireAuth, requireAdmin);

const reviewSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  reason: z.string().trim().max(500).optional(),
}).refine((v) => v.decision !== "rejected" || !!v.reason, { message: "reason required" });

adminRoutes.post("/payments/:id/review", async (c) => {
  const id = z.string().uuid().safeParse(c.req.param("id"));
  const body = reviewSchema.safeParse(await c.req.json().catch(() => null));
  if (!id.success || !body.success) return c.json({ error: "invalid_input" }, 400);

  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const result = await reviewPayment(db, { paymentId: id.data, adminId: c.get("user").id, ...body.data });
    if (result.ok) return c.json({ ok: true });
    return c.json({ error: result.reason }, result.reason === "not_found" ? 404 : 409);
  } finally {
    c.executionCtx.waitUntil(close());
  }
});
