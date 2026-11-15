import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

/**
 * One short-lived pool per request (Workers must not share I/O objects across
 * requests). The WebSocket driver gives real interactive transactions.
 * DATABASE_URL must be the Neon *pooled* connection string.
 */
export function createDb(databaseUrl: string) {
  const pool = new Pool({ connectionString: databaseUrl });
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}

export type Db = ReturnType<typeof createDb>["db"];
export { schema };
