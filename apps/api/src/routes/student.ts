import { Hono } from "hono";
import { and, desc, eq, gt } from "drizzle-orm";
import { z } from "zod";
import type { AppEnv } from "../env";
import { requireAuth } from "../middleware/auth";
import { createDb, schema } from "../db/client";
import { validateSlip } from "../services/uploads";

const { studentProfiles, enrollments, paymentSubmissions: pay, batches, courses, recordings, videoEntitlements } = schema;

export const studentRoutes = new Hono<AppEnv>();
studentRoutes.use("*", requireAuth);
studentRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  await next();
});

/**
 * Built per request: in Cloudflare Workers the clock reads 1970 at module load
 * (it only advances during a request), so the year range must not be computed globally.
 */
export function profileSchema(now = new Date()) {
  const year = now.getFullYear();
  return z.object({
    fullName: z.string().trim().min(2).max(100),
    phone: z.string().trim().regex(/^(\+94|0)\d{9}$/),
    school: z.string().trim().max(120).optional(),
    alYear: z.number().int().min(year).max(year + 5),
    consent: z.literal(true),
  });
}

studentRoutes.get("/profile", async (c) => {
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [p] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, c.get("user").id));
    return c.json({ profile: p ?? null });
  } finally { c.executionCtx.waitUntil(close()); }
});

studentRoutes.put("/profile", async (c) => {
  const parsed = profileSchema().safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "invalid_input" }, 400);
  const { consent: _c, ...v } = parsed.data;
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    await db.insert(studentProfiles)
      .values({ userId: c.get("user").id, ...v, consentAt: new Date() })
      .onConflictDoUpdate({ target: studentProfiles.userId, set: { ...v } });
    return c.json({ ok: true });
  } finally { c.executionCtx.waitUntil(close()); }
});

/** Active enrollments (not yet expired) — entitlement is decided here, server-side. */
studentRoutes.get("/enrollments", async (c) => {
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const rows = await db
      .select({
        id: enrollments.id, batchId: enrollments.batchId, billingMonth: enrollments.billingMonth,
        expiresAt: enrollments.expiresAt, batchName: batches.name, courseTitle: courses.title,
      })
      .from(enrollments)
      .innerJoin(batches, eq(batches.id, enrollments.batchId))
      .innerJoin(courses, eq(courses.id, batches.courseId))
      .where(and(eq(enrollments.studentId, c.get("user").id), gt(enrollments.expiresAt, new Date())))
      .orderBy(desc(enrollments.expiresAt));
    return c.json({ data: rows });
  } finally { c.executionCtx.waitUntil(close()); }
});

studentRoutes.get("/payments", async (c) => {
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const rows = await db
      .select({
        id: pay.id, type: pay.type, billingMonth: pay.billingMonth, amountMinor: pay.amountMinor,
        status: pay.status, createdAt: pay.createdAt,
      })
      .from(pay).where(eq(pay.studentId, c.get("user").id)).orderBy(desc(pay.createdAt)).limit(100);
    return c.json({ data: rows });
  } finally { c.executionCtx.waitUntil(close()); }
});

/** Current and next billing month in Asia/Colombo (UTC+05:30). */
export function allowedBillingMonths(now = new Date()) {
  const local = new Date(now.getTime() + 5.5 * 3600_000);
  const fmt = (y: number, m: number) => `${y + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
  const y = local.getUTCFullYear(), m = local.getUTCMonth();
  return [fmt(y, m), fmt(y, m + 1)];
}

const metaSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("monthly"), batchId: z.string().uuid(), billingMonth: z.string() }),
  z.object({ type: z.literal("recording"), recordingId: z.string().uuid() }),
]);

/**
 * multipart/form-data: `meta` (JSON) + `slip` (file).
 * The amount is derived from the database — the client cannot choose it.
 * Uploading does NOT grant access; an admin must approve.
 */
studentRoutes.post("/payments", async (c) => {
  if (!c.env.SLIPS) return c.json({ error: "storage_unavailable" }, 503);
  const form = await c.req.formData().catch(() => null);
  const slip = form?.get("slip");
  let metaRaw: unknown = null;
  try { metaRaw = JSON.parse(String(form?.get("meta") ?? "")); } catch { /* invalid */ }
  const meta = metaSchema.safeParse(metaRaw);
  if (!meta.success || !(slip instanceof File)) return c.json({ error: "invalid_input" }, 400);

  const checked = await validateSlip(slip);
  if (!checked.ok) return c.json({ error: checked.error }, 400);

  const userId = c.get("user").id;
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    let amountMinor: number;
    let target: { batchId: string; billingMonth: string } | { recordingId: string };

    if (meta.data.type === "monthly") {
      const { batchId, billingMonth } = meta.data;
      if (!allowedBillingMonths().includes(billingMonth)) return c.json({ error: "invalid_month" }, 400);
      const [b] = await db.select({ fee: batches.monthlyFeeMinor }).from(batches)
        .where(and(eq(batches.id, batchId), eq(batches.published, true)));
      if (!b) return c.json({ error: "not_found" }, 404);
      const [existing] = await db.select({ id: enrollments.id }).from(enrollments)
        .where(and(eq(enrollments.studentId, userId), eq(enrollments.batchId, batchId), eq(enrollments.billingMonth, billingMonth)));
      if (existing) return c.json({ error: "already_enrolled" }, 409);
      amountMinor = b.fee;
      target = { batchId, billingMonth };
    } else {
      const { recordingId } = meta.data;
      const [r] = await db.select({ price: recordings.priceMinor }).from(recordings)
        .where(and(eq(recordings.id, recordingId), eq(recordings.published, true)));
      if (!r) return c.json({ error: "not_found" }, 404);
      const [owned] = await db.select({ id: videoEntitlements.id }).from(videoEntitlements)
        .where(and(eq(videoEntitlements.studentId, userId), eq(videoEntitlements.recordingId, recordingId)));
      if (owned) return c.json({ error: "already_owned" }, 409);
      amountMinor = r.price;
      target = { recordingId };
    }

    const key = `slips/${userId}/${crypto.randomUUID()}.${checked.ext}`;
    await c.env.SLIPS.put(key, checked.bytes, { httpMetadata: { contentType: checked.mime } });
    try {
      const [row] = await db.insert(pay).values({
        studentId: userId, type: meta.data.type, amountMinor, slipKey: key, slipMime: checked.mime, ...target,
      }).returning({ id: pay.id });
      return c.json({ id: row.id, status: "pending" }, 201);
    } catch (e) {
      await c.env.SLIPS.delete(key); // don't orphan the file
      // unique partial index => a pending submission already exists
      if (String((e as { code?: string }).code) === "23505") return c.json({ error: "already_pending" }, 409);
      throw e;
    }
  } finally { c.executionCtx.waitUntil(close()); }
});
