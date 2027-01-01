import { describe, expect, it, vi } from "vitest";
import { Hono } from "hono";
import { requireAuth } from "./auth";
import type { AppEnv } from "../config/env";

const { verify, lookup } = vi.hoisted(() => ({ verify: vi.fn(), lookup: vi.fn() }));

vi.mock("jose", () => ({ createRemoteJWKSet: vi.fn(), jwtVerify: verify }));
vi.mock("../db/client", () => ({
  schema: { users: { id: "id" } },
  createDb: () => ({
    db: {
      insert: () => ({ values: () => ({ onConflictDoNothing: async () => {} }) }),
      select: () => ({ from: () => ({ where: lookup }) }),
    },
    close: async () => {},
  }),
}));

const app = new Hono<AppEnv>();
app.get("/me", requireAuth, c => c.json(c.get("user")));

function request() {
  return app.request("/me", { headers: { Authorization: "Bearer test" } },
    { SUPABASE_URL: "https://auth.example.com" }, { waitUntil: () => {}, passThroughOnException: () => {}, props: {} });
}

describe("account resolution after sign-in", () => {
  const payload = { sub: "user-id", email: "student@example.com", role: "admin" };

  it("applies the role from the local account", async () => {
    verify.mockResolvedValueOnce({ payload });
    lookup.mockResolvedValueOnce([{ role: "student", deletedAt: null }]);
    const res = await request();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: payload.sub, role: "student" });
  });

  it("reports a conflicting email if the insert did not create a matching account", async () => {
    verify.mockResolvedValueOnce({ payload });
    lookup.mockResolvedValueOnce([]);
    const res = await request();
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "account_conflict" });
  });

  it("keeps removed accounts blocked", async () => {
    verify.mockResolvedValueOnce({ payload });
    lookup.mockResolvedValueOnce([{ role: "student", deletedAt: new Date() }]);
    expect((await request()).status).toBe(403);
  });

  it("rejects a session when verification fails", async () => {
    verify.mockRejectedValueOnce(new Error("verification failed"));
    expect((await request()).status).toBe(401);
  });
});
