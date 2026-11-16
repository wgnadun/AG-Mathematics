import type { Bindings } from "../../config/env";

export type AdminResult<T> = { ok: true; data: T } | { ok: false; error: "not_configured" | "email_exists" | "weak_password" | "failed" };

/**
 * Supabase Auth admin API. Needs SUPABASE_SECRET_KEY (server-side only — never ship to the browser).
 * Legacy JWT-style service_role keys also need an Authorization header; new `sb_secret_` keys do not.
 */
function headers(key: string) {
  const h: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("ey")) h.Authorization = `Bearer ${key}`;
  return h;
}

export async function createAuthUser(
  env: Bindings,
  input: { email: string; password: string; fullName: string },
): Promise<AdminResult<{ id: string }>> {
  if (!env.SUPABASE_SECRET_KEY) return { ok: false, error: "not_configured" };
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: headers(env.SUPABASE_SECRET_KEY),
    body: JSON.stringify({
      email: input.email, password: input.password, email_confirm: true,
      user_metadata: { full_name: input.fullName, created_by_admin: true },
    }),
  });
  if (res.ok) return { ok: true, data: { id: ((await res.json()) as { id: string }).id } };
  const body = (await res.json().catch(() => ({}))) as { error_code?: string };
  if (body.error_code === "email_exists" || body.error_code === "user_already_exists") return { ok: false, error: "email_exists" };
  if (body.error_code === "weak_password") return { ok: false, error: "weak_password" };
  return { ok: false, error: "failed" };
}

export async function deleteAuthUser(env: Bindings, id: string): Promise<AdminResult<null>> {
  if (!env.SUPABASE_SECRET_KEY) return { ok: false, error: "not_configured" };
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${id}`, { method: "DELETE", headers: headers(env.SUPABASE_SECRET_KEY) });
  // 404 = already gone, which is the state we want
  return res.ok || res.status === 404 ? { ok: true, data: null } : { ok: false, error: "failed" };
}
