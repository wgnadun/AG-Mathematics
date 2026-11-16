import { Hono } from "hono";
import { and, count, desc, eq, gt, ilike, isNull, or } from "drizzle-orm";
import { z } from "zod";
import type { AppEnv } from "../../config/env";
import { requireAdmin, requireAuth } from "../../middleware/auth";
import { createDb, schema } from "../../db/client";
import { adminRecordingRoutes } from "../recordings/recordings";
import { adminRevenueRoutes } from "../revenue/revenue";
import { reviewPayment } from "../payments/payments";
import { createAuthUser, deleteAuthUser } from "../../integrations/supabase/supabaseAdmin";
import { validateImage } from "../../integrations/r2/uploads";
import { isZoomUrl } from "../../integrations/zoom/zoom";
import { GRADES } from "@ag/shared";

const { paymentSubmissions: pay, studentProfiles, users, courses, batches, auditLogs, enrollments } = schema;

export const adminRoutes = new Hono<AppEnv>();
adminRoutes.use("*", requireAuth, requireAdmin);
adminRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  await next();
});

adminRoutes.route("/", adminRecordingRoutes);
adminRoutes.route("/", adminRevenueRoutes);

const uuid = z.string().uuid();

/* ---------- payments ---------- */
adminRoutes.get("/payments", async (c) => {
  const status = z.enum(["pending", "approved", "rejected", "cancelled"]).catch("pending").parse(c.req.query("status"));
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const rows = await db
      .select({
        id: pay.id, type: pay.type, billingMonth: pay.billingMonth, amountMinor: pay.amountMinor,
        status: pay.status, createdAt: pay.createdAt, studentName: studentProfiles.fullName,
        studentEmail: users.email, batchId: pay.batchId, recordingId: pay.recordingId,
        recordingTitle: schema.recordings.title,
      })
      .from(pay)
      .innerJoin(users, eq(users.id, pay.studentId))
      .leftJoin(studentProfiles, eq(studentProfiles.userId, pay.studentId))
      .leftJoin(schema.recordings, eq(schema.recordings.id, pay.recordingId))
      .where(eq(pay.status, status))
      .orderBy(desc(pay.createdAt))
      .limit(100);
    return c.json({ data: rows });
  } finally { c.executionCtx.waitUntil(close()); }
});

/** Streams the private slip from R2. Never cached; admin only. */
adminRoutes.get("/payments/:id/slip", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  if (!id.success || !c.env.SLIPS) return c.json({ error: "not_found" }, 404);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [p] = await db.select({ key: pay.slipKey, mime: pay.slipMime }).from(pay).where(eq(pay.id, id.data));
    const obj = p && (await c.env.SLIPS.get(p.key));
    if (!p || !obj) return c.json({ error: "not_found" }, 404);
    return new Response(obj.body, {
      headers: {
        "Content-Type": p.mime,
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; sandbox",
      },
    });
  } finally { c.executionCtx.waitUntil(close()); }
});

const reviewSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  reason: z.string().trim().max(500).optional(),
}).refine((v) => v.decision !== "rejected" || !!v.reason, { message: "reason required" });

adminRoutes.post("/payments/:id/review", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  const body = reviewSchema.safeParse(await c.req.json().catch(() => null));
  if (!id.success || !body.success) return c.json({ error: "invalid_input" }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const result = await reviewPayment(db, { paymentId: id.data, adminId: c.get("user").id, ...body.data });
    if (result.ok) return c.json({ ok: true });
    return c.json({ error: result.reason }, result.reason === "not_found" ? 404 : 409);
  } finally { c.executionCtx.waitUntil(close()); }
});

/* ---------- courses & batches ---------- */
const courseSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]{2,60}$/),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).default(""),
  published: z.boolean().default(false),
});

adminRoutes.get("/courses", async (c) => {
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const rows = await db.select().from(courses).orderBy(desc(courses.createdAt));
    return c.json({ data: rows.map(({ imageKey, ...r }) => ({ ...r, imageUrl: imageKey ? `/api/${imageKey}` : null })) });
  }
  finally { c.executionCtx.waitUntil(close()); }
});

adminRoutes.post("/courses", async (c) => {
  const v = courseSchema.safeParse(await c.req.json().catch(() => null));
  if (!v.success) return c.json({ error: "invalid_input" }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [row] = await db.insert(courses).values(v.data).returning();
    await db.insert(auditLogs).values({ actorId: c.get("user").id, action: "course.create", entity: "course", entityId: row.id });
    return c.json({ data: row }, 201);
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return c.json({ error: "slug_taken" }, 409);
    throw e;
  } finally { c.executionCtx.waitUntil(close()); }
});

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const slotSchema = z.object({ weekday: z.number().int().min(0).max(6), startTime: hhmm, endTime: hhmm })
  .refine((v) => v.endTime > v.startTime, { message: "end must be after start" });

export const batchSchema = z.object({
  courseId: uuid,
  name: z.string().trim().min(2).max(120),
  grade: z.enum(GRADES),
  mode: z.enum(["physical", "online"]),
  location: z.string().trim().max(160).optional(),
  monthlyFeeMinor: z.number().int().min(0).max(100_000_000),
  capacity: z.number().int().min(1).max(10_000).optional(),
  zoomJoinUrl: z.string().trim().max(500).optional(),
  zoomPasscode: z.string().trim().max(50).optional(),
  published: z.boolean().default(false),
  schedules: z.array(slotSchema).max(14).default([]),
}).superRefine((v, ctx) => {
  if (v.zoomJoinUrl && !isZoomUrl(v.zoomJoinUrl))
    ctx.addIssue({ code: "custom", path: ["zoomJoinUrl"], message: "must be a https://…zoom.us link" });
});

/** Zoom details only make sense for online classes; physical classes never store them. */
function batchValues(v: z.infer<typeof batchSchema>) {
  const online = v.mode === "online";
  return {
    courseId: v.courseId, name: v.name, grade: v.grade, mode: v.mode,
    location: online ? null : v.location || null,
    monthlyFeeMinor: v.monthlyFeeMinor, capacity: v.capacity ?? null,
    zoomJoinUrl: online ? v.zoomJoinUrl || null : null,
    zoomPasscode: online ? v.zoomPasscode || null : null,
    published: v.published,
  };
}

adminRoutes.get("/batches", async (c) => {
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const rows = await db
      .select({
        id: batches.id, courseId: batches.courseId, courseTitle: courses.title, name: batches.name,
        grade: batches.grade, mode: batches.mode, location: batches.location,
        monthlyFeeMinor: batches.monthlyFeeMinor, capacity: batches.capacity,
        zoomJoinUrl: batches.zoomJoinUrl, zoomPasscode: batches.zoomPasscode, published: batches.published,
      })
      .from(batches).innerJoin(courses, eq(courses.id, batches.courseId))
      .orderBy(desc(batches.createdAt)).limit(200);
    const slots = await db.select().from(schema.classSchedules);
    const active = await db.select({ batchId: enrollments.batchId, n: count() }).from(enrollments)
      .where(gt(enrollments.expiresAt, new Date())).groupBy(enrollments.batchId);
    const activeBy = new Map(active.map((r) => [r.batchId, r.n]));
    return c.json({
      data: rows.map((r) => ({
        ...r,
        activeEnrollments: activeBy.get(r.id) ?? 0,
        schedules: slots.filter((s) => s.batchId === r.id)
          .map(({ weekday, startTime, endTime }) => ({ weekday, startTime, endTime }))
          .sort((x, y) => x.weekday - y.weekday || x.startTime.localeCompare(y.startTime)),
      })),
    });
  } finally { c.executionCtx.waitUntil(close()); }
});

adminRoutes.post("/batches", async (c) => {
  const v = batchSchema.safeParse(await c.req.json().catch(() => null));
  if (!v.success) return c.json({ error: "invalid_input", fields: v.error.issues.map((i) => i.path.join(".")) }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [course] = await db.select({ id: courses.id }).from(courses).where(eq(courses.id, v.data.courseId));
    if (!course) return c.json({ error: "course_not_found" }, 404);
    const row = await db.transaction(async (tx) => {
      const [b] = await tx.insert(batches).values(batchValues(v.data)).returning({ id: batches.id });
      if (v.data.schedules.length) await tx.insert(schema.classSchedules).values(v.data.schedules.map((s) => ({ ...s, batchId: b.id })));
      await tx.insert(auditLogs).values({ actorId: c.get("user").id, action: "batch.create", entity: "batch", entityId: b.id });
      return b;
    });
    return c.json({ id: row.id }, 201);
  } finally { c.executionCtx.waitUntil(close()); }
});

adminRoutes.put("/batches/:id", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  const v = batchSchema.safeParse(await c.req.json().catch(() => null));
  if (!id.success || !v.success) return c.json({ error: "invalid_input", fields: v.success ? [] : v.error.issues.map((i) => i.path.join(".")) }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const found = await db.transaction(async (tx) => {
      const upd = await tx.update(batches).set(batchValues(v.data)).where(eq(batches.id, id.data)).returning({ id: batches.id });
      if (!upd.length) return false;
      await tx.delete(schema.classSchedules).where(eq(schema.classSchedules.batchId, id.data));
      if (v.data.schedules.length) await tx.insert(schema.classSchedules).values(v.data.schedules.map((s) => ({ ...s, batchId: id.data })));
      // Never log the Zoom link/passcode.
      await tx.insert(auditLogs).values({ actorId: c.get("user").id, action: "batch.update", entity: "batch", entityId: id.data, meta: { zoomSet: !!v.data.zoomJoinUrl } });
      return true;
    });
    return found ? c.json({ ok: true }) : c.json({ error: "not_found" }, 404);
  } finally { c.executionCtx.waitUntil(close()); }
});

/**
 * Deletes a class only if nothing depends on it. Classes with enrollments, payments,
 * recordings or live sessions must be unpublished instead, to protect student/payment history.
 */
adminRoutes.delete("/batches/:id", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "invalid_input" }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [b] = await db.select({ id: batches.id, name: batches.name }).from(batches).where(eq(batches.id, id.data));
    if (!b) return c.json({ error: "not_found" }, 404);
    const counts = await Promise.all([
      db.select({ n: count() }).from(enrollments).where(eq(enrollments.batchId, id.data)),
      db.select({ n: count() }).from(pay).where(eq(pay.batchId, id.data)),
      db.select({ n: count() }).from(schema.recordings).where(eq(schema.recordings.batchId, id.data)),
      db.select({ n: count() }).from(schema.liveSessions).where(eq(schema.liveSessions.batchId, id.data)),
    ]);
    if (counts.some(([r]) => r.n > 0)) return c.json({ error: "has_records" }, 409);
    await db.transaction(async (tx) => {
      await tx.delete(batches).where(eq(batches.id, id.data)); // schedules cascade
      await tx.insert(auditLogs).values({ actorId: c.get("user").id, action: "batch.delete", entity: "batch", entityId: id.data, meta: { name: b.name } });
    });
    return c.json({ ok: true });
  } finally { c.executionCtx.waitUntil(close()); }
});

/* ---------- students ---------- */
adminRoutes.get("/students", async (c) => {
  const q = (c.req.query("q") ?? "").trim().slice(0, 80).replace(/[%_\\]/g, "");
  const page = Math.max(1, Number(c.req.query("page")) || 1);
  const size = 25;
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const where = and(
      eq(users.role, "student"), isNull(users.deletedAt),
      q ? or(ilike(users.email, `%${q}%`), ilike(studentProfiles.fullName, `%${q}%`), ilike(studentProfiles.phone, `%${q}%`)) : undefined,
    );
    const rows = await db
      .select({
        id: users.id, email: users.email, createdAt: users.createdAt,
        fullName: studentProfiles.fullName, phone: studentProfiles.phone,
        school: studentProfiles.school, grade: studentProfiles.grade,
      })
      .from(users).leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
      .where(where).orderBy(desc(users.createdAt)).limit(size).offset((page - 1) * size);
    const [{ total }] = await db.select({ total: count() }).from(users)
      .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id)).where(where);
    // active-enrollment counts for just this page
    const active = new Map<string, number>();
    if (rows.length) {
      const e = await db.select({ studentId: enrollments.studentId, n: count() }).from(enrollments)
        .where(gt(enrollments.expiresAt, new Date())).groupBy(enrollments.studentId);
      for (const r of e) active.set(r.studentId, r.n);
    }
    return c.json({ data: rows.map((r) => ({ ...r, activeEnrollments: active.get(r.id) ?? 0 })), total, page, size });
  } finally { c.executionCtx.waitUntil(close()); }
});

export function newStudentSchema() {
  return z.object({
    email: z.string().trim().toLowerCase().email().max(200),
    password: z.string().min(8).max(72),
    fullName: z.string().trim().min(2).max(100),
    phone: z.string().trim().regex(/^(\+94|0)\d{9}$/),
    school: z.string().trim().max(120).optional(),
    grade: z.enum(GRADES),
  });
}

/** Admin creates a ready-to-use student: confirmed sign-in account + profile. */
adminRoutes.post("/students", async (c) => {
  const v = newStudentSchema().safeParse(await c.req.json().catch(() => null));
  if (!v.success) return c.json({ error: "invalid_input" }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, v.data.email));
    if (taken) return c.json({ error: "email_exists" }, 409);

    const auth = await createAuthUser(c.env, v.data);
    if (!auth.ok) {
      const status = { not_configured: 503, email_exists: 409, weak_password: 400, failed: 502 }[auth.error];
      return c.json({ error: auth.error }, status as 503);
    }
    const id = auth.data.id;
    try {
      await db.transaction(async (tx) => {
        await tx.insert(users).values({ id, email: v.data.email, role: "student" });
        await tx.insert(studentProfiles).values({
          userId: id, fullName: v.data.fullName, phone: v.data.phone,
          school: v.data.school, grade: v.data.grade, consentAt: new Date(),
        });
        await tx.insert(auditLogs).values({ actorId: c.get("user").id, action: "student.create", entity: "user", entityId: id, meta: { email: v.data.email } });
      });
    } catch (e) {
      await deleteAuthUser(c.env, id); // don't leave an orphan sign-in account
      throw e;
    }
    return c.json({ id }, 201);
  } finally { c.executionCtx.waitUntil(close()); }
});

/**
 * Removes a student: revokes sign-in, deletes personal profile data, and flags the user.
 * Payment/enrollment rows are kept for accounting and audit (email is anonymised).
 */
adminRoutes.delete("/students/:id", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "invalid_input" }, 400);
  if (id.data === c.get("user").id) return c.json({ error: "cannot_remove_self" }, 400);

  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [u] = await db.select({ role: users.role, email: users.email, deletedAt: users.deletedAt }).from(users).where(eq(users.id, id.data));
    if (!u || u.deletedAt) return c.json({ error: "not_found" }, 404);
    if (u.role !== "student") return c.json({ error: "not_a_student" }, 403);

    const auth = await deleteAuthUser(c.env, id.data); // if unconfigured, the DB flag still blocks access
    await db.transaction(async (tx) => {
      await tx.delete(studentProfiles).where(eq(studentProfiles.userId, id.data));
      await tx.delete(schema.notifications).where(eq(schema.notifications.userId, id.data));
      await tx.update(users).set({ deletedAt: new Date(), email: `removed+${id.data}@removed.invalid` }).where(eq(users.id, id.data));
      await tx.insert(auditLogs).values({
        actorId: c.get("user").id, action: "student.remove", entity: "user", entityId: id.data,
        meta: { email: u.email, authAccountDeleted: auth.ok },
      });
    });
    return c.json({ ok: true, authAccountDeleted: auth.ok });
  } finally { c.executionCtx.waitUntil(close()); }
});

adminRoutes.patch("/courses/:id", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  const v = z.object({ published: z.boolean() }).safeParse(await c.req.json().catch(() => null));
  if (!id.success || !v.success) return c.json({ error: "invalid_input" }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [row] = await db.update(courses).set({ published: v.data.published }).where(eq(courses.id, id.data)).returning({ id: courses.id });
    if (!row) return c.json({ error: "not_found" }, 404);
    await db.insert(auditLogs).values({ actorId: c.get("user").id, action: v.data.published ? "course.publish" : "course.unpublish", entity: "course", entityId: id.data });
    return c.json({ ok: true });
  } finally { c.executionCtx.waitUntil(close()); }
});

/** multipart/form-data with an `image` file. Replaces any existing cover. */
adminRoutes.put("/courses/:id/image", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "invalid_input" }, 400);
  if (!c.env.MEDIA) return c.json({ error: "storage_unavailable" }, 503);
  const file = (await c.req.formData().catch(() => null))?.get("image");
  if (!(file instanceof File)) return c.json({ error: "invalid_input" }, 400);
  const img = await validateImage(file);
  if (!img.ok) return c.json({ error: img.error }, 400);

  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [course] = await db.select({ imageKey: courses.imageKey }).from(courses).where(eq(courses.id, id.data));
    if (!course) return c.json({ error: "not_found" }, 404);
    const key = `media/courses/${id.data}-${crypto.randomUUID().slice(0, 8)}.${img.ext}`;
    await c.env.MEDIA.put(key, img.bytes, { httpMetadata: { contentType: img.mime } });
    await db.update(courses).set({ imageKey: key }).where(eq(courses.id, id.data));
    if (course.imageKey) await c.env.MEDIA.delete(course.imageKey);
    await db.insert(auditLogs).values({ actorId: c.get("user").id, action: "course.image.set", entity: "course", entityId: id.data });
    return c.json({ imageUrl: `/api/${key}` });
  } finally { c.executionCtx.waitUntil(close()); }
});

adminRoutes.delete("/courses/:id/image", async (c) => {
  const id = uuid.safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "invalid_input" }, 400);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const [course] = await db.select({ imageKey: courses.imageKey }).from(courses).where(eq(courses.id, id.data));
    if (!course) return c.json({ error: "not_found" }, 404);
    await db.update(courses).set({ imageKey: null }).where(eq(courses.id, id.data));
    if (course.imageKey && c.env.MEDIA) await c.env.MEDIA.delete(course.imageKey);
    await db.insert(auditLogs).values({ actorId: c.get("user").id, action: "course.image.remove", entity: "course", entityId: id.data });
    return c.json({ ok: true });
  } finally { c.executionCtx.waitUntil(close()); }
});
