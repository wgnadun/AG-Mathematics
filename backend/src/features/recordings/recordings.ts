import { Hono } from "hono";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { AppEnv } from "../../config/env";
import { createDb, schema } from "../../db/client";
import { parseYoutubeId } from "../../integrations/youtube/youtube";

const { recordings, batches, courses, paymentSubmissions: pay, videoEntitlements, auditLogs } = schema;
const uuid = z.string().uuid();

/**
 * Past lessons are unlisted YouTube videos. The video id is a secret: it is NEVER returned by a
 * public or listing endpoint, only by `/student/recordings/:id/watch` for a student whose payment
 * for that recording was approved (a `video_entitlements` row).
 */

/* ---------- public: catalogue (no video id) ---------- */
export const publicRecordingRoutes = new Hono<AppEnv>();

publicRecordingRoutes.get("/recordings", async (c) => {
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const rows = await db
      .select({
        id: recordings.id, title: recordings.title, topic: recordings.topic, recordedOn: recordings.recordedOn,
        priceMinor: recordings.priceMinor, grade: batches.grade, courseTitle: courses.title,
      })
      .from(recordings)
      .leftJoin(batches, eq(batches.id, recordings.batchId))
      .leftJoin(courses, eq(courses.id, batches.courseId))
      .where(eq(recordings.published, true))
      .orderBy(desc(recordings.recordedOn), desc(recordings.id))
      .limit(200);
    c.header("Cache-Control", "public, max-age=60, s-maxage=300");
    return c.json({ data: rows });
  } finally { c.executionCtx.waitUntil(close()); }
});

/* ---------- student (mounted under requireAuth) ---------- */
export const studentRecordingRoutes = new Hono<AppEnv>();

/** Per-recording state for the signed-in student: owned / pending / rejected. Absent = not purchased. */
studentRecordingRoutes.get("/recordings/access", async (c) => {
  const userId = c.get("user").id;
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const owned = await db.select({ recordingId: videoEntitlements.recordingId }).from(videoEntitlements)
      .where(eq(videoEntitlements.studentId, userId));
    const pays = await db
      .select({
        recordingId: pay.recordingId, status: pay.status, createdAt: pay.createdAt,
        reason: sql<string | null>`(select r.reason from payment_reviews r where r.payment_id = ${pay.id} order by r.created_at desc limit 1)`,
      })
      .from(pay).where(and(eq(pay.studentId, userId), eq(pay.type, "recording"))).orderBy(desc(pay.createdAt));

    const out = new Map<string, { recordingId: string; status: "owned" | "pending" | "rejected"; reason: string | null }>();
    for (const o of owned) out.set(o.recordingId, { recordingId: o.recordingId, status: "owned", reason: null });
    for (const p of pays) {
      if (!p.recordingId || out.has(p.recordingId)) continue; // newest slip decides (rows are newest-first)
      if (p.status === "pending" || p.status === "rejected") out.set(p.recordingId, { recordingId: p.recordingId, status: p.status, reason: p.reason });
    }
    return c.json({ data: [...out.values()] });
  } finally { c.executionCtx.waitUntil(close()); }
});

/** Releases the YouTube id only to a student who owns this recording. */
studentRecordingRoutes.get("/recordings/:id/watch", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "invalid_input" }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [row] = await db
      .select({ title: recordings.title, topic: recordings.topic, videoId: recordings.providerVideoId, provider: recordings.provider })
      .from(videoEntitlements)
      .innerJoin(recordings, eq(recordings.id, videoEntitlements.recordingId))
      .where(and(eq(videoEntitlements.studentId, c.get("user").id), eq(videoEntitlements.recordingId, id.data), eq(recordings.published, true)))
      .limit(1);
    if (!row || row.provider !== "youtube") return c.json({ error: "not_purchased" }, 403);
    return c.json({ title: row.title, topic: row.topic, videoId: row.videoId });
  } finally { c.executionCtx.waitUntil(close()); }
});

/* ---------- admin (mounted under requireAuth + requireAdmin) ---------- */
export const recordingSchema = z.object({
  title: z.string().trim().min(2).max(160),
  topic: z.string().trim().max(160).optional(),
  recordedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  batchId: uuid.optional(),
  priceMinor: z.number().int().min(1).max(100_000_000),
  youtubeUrl: z.string().trim().max(300),
  published: z.boolean().default(false),
}).superRefine((v, ctx) => {
  if (!parseYoutubeId(v.youtubeUrl)) ctx.addIssue({ code: "custom", path: ["youtubeUrl"], message: "must be a YouTube video link" });
});

function values(v: z.infer<typeof recordingSchema>) {
  return {
    title: v.title, topic: v.topic || null, recordedOn: v.recordedOn ?? null, batchId: v.batchId ?? null,
    priceMinor: v.priceMinor, provider: "youtube", providerVideoId: parseYoutubeId(v.youtubeUrl)!, published: v.published,
  };
}

export const adminRecordingRoutes = new Hono<AppEnv>();

adminRecordingRoutes.get("/recordings", async (c) => {
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const rows = await db
      .select({
        id: recordings.id, title: recordings.title, topic: recordings.topic, recordedOn: recordings.recordedOn,
        batchId: recordings.batchId, priceMinor: recordings.priceMinor, published: recordings.published,
        videoId: recordings.providerVideoId, batchName: batches.name, grade: batches.grade,
      })
      .from(recordings).leftJoin(batches, eq(batches.id, recordings.batchId))
      .orderBy(desc(recordings.recordedOn), desc(recordings.id)).limit(300);
    return c.json({ data: rows.map(({ videoId, ...r }) => ({ ...r, youtubeUrl: `https://youtu.be/${videoId}` })) });
  } finally { c.executionCtx.waitUntil(close()); }
});

adminRecordingRoutes.post("/recordings", async (c) => {
  const v = recordingSchema.safeParse(await c.req.json().catch(() => null));
  if (!v.success) return c.json({ error: "invalid_input", fields: v.error.issues.map((i) => i.path.join(".")) }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    if (v.data.batchId) {
      const [b] = await db.select({ id: batches.id }).from(batches).where(eq(batches.id, v.data.batchId));
      if (!b) return c.json({ error: "batch_not_found" }, 404);
    }
    const [row] = await db.insert(recordings).values(values(v.data)).returning({ id: recordings.id });
    await db.insert(auditLogs).values({ actorId: c.get("user").id, action: "recording.create", entity: "recording", entityId: row.id });
    return c.json({ id: row.id }, 201);
  } finally { c.executionCtx.waitUntil(close()); }
});

adminRecordingRoutes.put("/recordings/:id", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  const v = recordingSchema.safeParse(await c.req.json().catch(() => null));
  if (!id.success || !v.success) return c.json({ error: "invalid_input", fields: v.success ? [] : v.error.issues.map((i) => i.path.join(".")) }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [row] = await db.update(recordings).set(values(v.data)).where(eq(recordings.id, id.data)).returning({ id: recordings.id });
    if (!row) return c.json({ error: "not_found" }, 404);
    await db.insert(auditLogs).values({ actorId: c.get("user").id, action: "recording.update", entity: "recording", entityId: id.data });
    return c.json({ ok: true });
  } finally { c.executionCtx.waitUntil(close()); }
});

adminRecordingRoutes.patch("/recordings/:id", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  const v = z.object({ published: z.boolean() }).safeParse(await c.req.json().catch(() => null));
  if (!id.success || !v.success) return c.json({ error: "invalid_input" }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [row] = await db.update(recordings).set({ published: v.data.published }).where(eq(recordings.id, id.data)).returning({ id: recordings.id });
    if (!row) return c.json({ error: "not_found" }, 404);
    await db.insert(auditLogs).values({ actorId: c.get("user").id, action: v.data.published ? "recording.publish" : "recording.unpublish", entity: "recording", entityId: id.data });
    return c.json({ ok: true });
  } finally { c.executionCtx.waitUntil(close()); }
});

/** Only recordings nobody has paid for can be deleted; otherwise unpublish to keep payment history. */
adminRecordingRoutes.delete("/recordings/:id", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "invalid_input" }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [used] = await db.select({ id: pay.id }).from(pay).where(eq(pay.recordingId, id.data)).limit(1);
    if (used) return c.json({ error: "has_records" }, 409);
    const [row] = await db.delete(recordings).where(eq(recordings.id, id.data)).returning({ id: recordings.id });
    if (!row) return c.json({ error: "not_found" }, 404);
    await db.insert(auditLogs).values({ actorId: c.get("user").id, action: "recording.delete", entity: "recording", entityId: id.data });
    return c.json({ ok: true });
  } finally { c.executionCtx.waitUntil(close()); }
});
