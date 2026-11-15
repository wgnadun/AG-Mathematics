import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";
import { requireAuth } from "./middleware/auth";
import { publicRoutes } from "./routes/public";
import { adminRoutes } from "./routes/admin";
import { studentRoutes } from "./routes/student";
import { mediaRoutes } from "./routes/media";

const app = new Hono<AppEnv>();

app.use("*", secureHeaders());

const api = new Hono<AppEnv>();
api.get("/health", (c) => c.json({ ok: true }));
api.route("/", publicRoutes);
api.route("/", mediaRoutes);
api.get("/me", requireAuth, (c) => {
  c.header("Cache-Control", "private, no-store");
  return c.json({ user: c.get("user") });
});
api.route("/student", studentRoutes);
api.route("/admin", adminRoutes);

app.route("/api", api);

app.onError((err, c) => {
  console.error("unhandled", err.name); // never log tokens / bodies
  return c.json({ error: "internal_error" }, 500);
});
app.notFound((c) => c.json({ error: "not_found" }, 404));

export default app;
