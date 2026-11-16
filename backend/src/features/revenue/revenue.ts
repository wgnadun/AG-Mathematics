import { Hono } from "hono";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { GRADES } from "@ag/shared";
import type { AppEnv } from "../../config/env";
import { createDb, schema } from "../../db/client";
import { resolveRange, summarizeRevenue, type RevenueRow } from "./summary";

const { paymentSubmissions: pay, paymentReviews: rev, batches, courses, recordings } = schema;

/** Optional filters, all from the query string. Invalid values are ignored rather than failing the page. */
const filterSchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  type: z.enum(["monthly", "recording"]).optional().catch(undefined),
  grade: z.enum(GRADES).optional().catch(undefined),
  batchId: z.string().uuid().optional().catch(undefined),
});

/**
 * Revenue = APPROVED payments only, dated by the admin's approval time (Asia/Colombo).
 * Pending/rejected slips are never counted. Mounted under requireAuth + requireAdmin.
 *
 * Filters: from/to (YYYY-MM, inclusive, max 36 months), type, grade, batchId.
 * A payment's class is its batch (monthly) or the lesson's class (past lessons, if it has one);
 * filtering by grade/class therefore excludes lessons that are not attached to a class.
 */
export const adminRevenueRoutes = new Hono<AppEnv>();

adminRevenueRoutes.get("/revenue", async (c) => {
  const f = filterSchema.parse(c.req.query());
  const range = resolveRange(f.from, f.to);
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const total = sql<number>`coalesce(sum(${pay.amountMinor}), 0)::int`;
    const n = sql<number>`count(*)::int`;
    const month = sql<string>`to_char(${rev.createdAt} at time zone 'Asia/Colombo', 'YYYY-MM')`;

    // Same filters for every query; `batches` is joined appropriately in each one.
    const scope = [
      f.type ? eq(pay.type, f.type) : undefined,
      f.grade ? eq(batches.grade, f.grade) : undefined,
      f.batchId ? eq(batches.id, f.batchId) : undefined,
    ];
    const approved = and(eq(pay.status, "approved"), eq(rev.decision, "approved"), ...scope);
    const inPeriod = and(approved, sql`${month} >= ${range.from}`, sql`${month} <= ${range.to}`);
    const joinRev = eq(rev.paymentId, pay.id);
    const effectiveBatch = sql`coalesce(${pay.batchId}, ${recordings.batchId})`;

    const [rows, classes, lessons, [pending]] = await Promise.all([
      db.select({ month, type: pay.type, total, n }).from(pay).innerJoin(rev, joinRev)
        .leftJoin(recordings, eq(recordings.id, pay.recordingId))
        .leftJoin(batches, sql`${batches.id} = ${effectiveBatch}`)
        .where(approved).groupBy(month, pay.type),
      db.select({ id: batches.id, name: batches.name, grade: batches.grade, courseTitle: courses.title, total, n })
        .from(pay).innerJoin(rev, joinRev)
        .innerJoin(batches, eq(batches.id, pay.batchId)).innerJoin(courses, eq(courses.id, batches.courseId))
        .where(inPeriod).groupBy(batches.id, courses.title).orderBy(desc(total)).limit(10),
      db.select({ id: recordings.id, title: recordings.title, total, n })
        .from(pay).innerJoin(rev, joinRev).innerJoin(recordings, eq(recordings.id, pay.recordingId))
        .leftJoin(batches, eq(batches.id, recordings.batchId))
        .where(inPeriod).groupBy(recordings.id).orderBy(desc(total)).limit(10),
      db.select({ total, n }).from(pay)
        .leftJoin(recordings, eq(recordings.id, pay.recordingId))
        .leftJoin(batches, sql`${batches.id} = ${effectiveBatch}`)
        .where(and(eq(pay.status, "pending"), ...scope)),
    ]);

    return c.json({
      ...summarizeRevenue(rows as RevenueRow[], new Date(), range),
      range,
      filters: { type: f.type ?? null, grade: f.grade ?? null, batchId: f.batchId ?? null },
      pending: { totalMinor: pending?.total ?? 0, count: pending?.n ?? 0 },
      topClasses: classes,
      topLessons: lessons,
    });
  } finally { c.executionCtx.waitUntil(close()); }
});
