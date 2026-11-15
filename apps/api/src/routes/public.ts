import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { AppEnv } from "../env";
import { createDb, schema } from "../db/client";

export const publicRoutes = new Hono<AppEnv>();

publicRoutes.get("/classes", async (c) => {
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    const rows = await db
      .select({
        id: schema.batches.id, name: schema.batches.name, examYear: schema.batches.examYear,
        mode: schema.batches.mode, location: schema.batches.location,
        monthlyFeeMinor: schema.batches.monthlyFeeMinor,
        courseTitle: schema.courses.title, courseSlug: schema.courses.slug,
        imageKey: schema.courses.imageKey,
      })
      .from(schema.batches)
      .innerJoin(schema.courses, eq(schema.courses.id, schema.batches.courseId))
      .where(eq(schema.batches.published, true))
      .limit(100);
    c.header("Cache-Control", "public, max-age=60, s-maxage=300");
    return c.json({ data: rows.map(({ imageKey, ...r }) => ({ ...r, imageUrl: imageKey ? `/api/${imageKey}` : null })) });
  } finally {
    c.executionCtx.waitUntil(close());
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(200).optional(),
  phone: z.string().trim().max(30).optional(),
  message: z.string().trim().min(5).max(2000),
});

publicRoutes.post("/contact", async (c) => {
  const parsed = contactSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "invalid_input" }, 400);
  // TODO(phase 9): Cloudflare Turnstile + rate limiting before insert.
  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    await db.insert(schema.contactInquiries).values(parsed.data);
    return c.json({ ok: true }, 201);
  } finally {
    c.executionCtx.waitUntil(close());
  }
});
