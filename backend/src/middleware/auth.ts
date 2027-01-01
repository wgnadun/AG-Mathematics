import { createRemoteJWKSet, jwtVerify } from "jose";
import type { MiddlewareHandler } from "hono";
import { eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../config/env";
import { createDb, schema } from "../db/client";

// Cached per isolate; jose handles key rotation / refetch.
const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function jwks(supabaseUrl: string) {
  let set = jwksCache.get(supabaseUrl);
  if (!set) {
    set = createRemoteJWKSet(new URL(`${supabaseUrl}/auth/v1/.well-known/jwks.json`));
    jwksCache.set(supabaseUrl, set);
  }
  return set;
}

/**
 * Verifies the Supabase-issued JWT (signature, issuer, audience, expiry).
 * Identity comes from the token; the ROLE comes only from our database.
 * Tokens are never logged.
 */
export const requireAuth: MiddlewareHandler<AppEnv> = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header("Authorization");
  if (!header?.startsWith("Bearer ")) return c.json({ error: "unauthorized" }, 401);

  let sub: string;
  let email: string;
  try {
    const origin = c.env.SUPABASE_URL.trim().replace(/\/+$/, "");
    const { payload } = await jwtVerify(header.slice(7), jwks(origin), {
      issuer: `${origin}/auth/v1`,
      audience: "authenticated",
    });
    if (!payload.sub || typeof payload.email !== "string") throw new Error("bad claims");
    sub = payload.sub;
    email = payload.email;
  } catch {
    return c.json({ error: "unauthorized" }, 401);
  }

  const { db, close } = createDb(c.env.DATABASE_URL);
  try {
    // First verified request creates the student row; role defaults to student.
    await db.insert(schema.users).values({ id: sub, email }).onConflictDoNothing();
    const [row] = await db
      .select({ role: schema.users.role, deletedAt: schema.users.deletedAt })
      .from(schema.users).where(eq(schema.users.id, sub));
    // An email conflict with a different auth ID must not create a session
    // without a matching local account or attach it to the other user's data.
    if (!row) return c.json({ error: "account_conflict" }, 409);
    // Removed by an admin: block even if the (still unexpired) token is valid.
    if (row.deletedAt) return c.json({ error: "account_removed" }, 403);
    c.set("user", { id: sub, email, role: row.role });
  } finally {
    c.executionCtx.waitUntil(close());
  }
  await next();
});

export const requireAdmin: MiddlewareHandler<AppEnv> = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get("user").role !== "admin") return c.json({ error: "forbidden" }, 403);
  await next();
});
