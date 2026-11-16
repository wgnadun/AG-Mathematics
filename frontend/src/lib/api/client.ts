import { supabase } from "../supabase/client";

export class ApiError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

async function token() {
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  return data.session?.access_token;
}

/** Fetch the API with the Supabase access token. FormData bodies set their own content-type. */
export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const t = await token();
  if (t) headers.set("Authorization", `Bearer ${t}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const res = await fetch(`/api${path}`, { ...init, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? "error");
  }
  return res.json() as Promise<T>;
}

export async function apiBlob(path: string): Promise<Blob> {
  const t = await token();
  const res = await fetch(`/api${path}`, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
  if (!res.ok) throw new ApiError(res.status, "error");
  return res.blob();
}
