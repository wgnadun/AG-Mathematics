import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./config/env";
import { requireAuth } from "./middleware/auth";
import { publicRoutes } from "./features/public-site/public";
import { adminRoutes } from "./features/admin/admin";
import { studentRoutes } from "./features/students/student";
import { mediaRoutes } from "./features/media/media";
import { publicRecordingRoutes } from "./features/recordings/recordings";

const app = new Hono<AppEnv>();

app.use("*", secureHeaders());

const api = new Hono<AppEnv>();
api.get("/health", (c) => c.json({ ok: true }));
api.route("/", publicRoutes);
api.route("/", mediaRoutes);
api.route("/", publicRecordingRoutes);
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
