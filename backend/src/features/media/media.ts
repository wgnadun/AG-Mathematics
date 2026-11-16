import { Hono } from "hono";
import type { AppEnv } from "../../config/env";

export const mediaRoutes = new Hono<AppEnv>();

// Only the public MEDIA bucket is reachable here, and only under the media/ prefix.
const KEY = /^media\/[a-z0-9][a-z0-9/_.-]{0,150}$/;

mediaRoutes.get("/media/*", async (c) => {
  const key = c.req.path.replace(/^\/api\//, "");
  if (!c.env.MEDIA || !KEY.test(key) || key.includes("..")) return c.json({ error: "not_found" }, 404);
  const obj = await c.env.MEDIA.get(key);
  if (!obj) return c.json({ error: "not_found" }, 404);
  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream",
      // keys are random per upload, so a long immutable cache is safe
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
