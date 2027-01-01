import { createClient } from "@supabase/supabase-js";
import { isPagesPreview } from "../../app/config/config";

const url = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, "");
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

// Let the SDK exchange a one-time code in the initiating browser. Session
// credentials should never appear in a new login's redirect URL.
export const supabase = !isPagesPreview && url && key
  ? createClient(url, key, { auth: { flowType: "pkce" } })
  : null;
export const authConfigured = supabase !== null;
export const dashboardPath = "/student/dashboard";
export const accountRedirect = window.location.origin + dashboardPath;

// The SDK builds an OAuth URL locally. Check the provider before leaving the app
// so a paused project or disabled provider doesn't strand people on an error page.
export async function startGoogleLogin(): Promise<string | null> {
  if (!supabase) return "Sign-in is unavailable right now.";
  try {
    const response = await fetch(url + "/auth/v1/settings", {
      headers: { apikey: key },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return "The sign-in service is unavailable. Please try again later.";
    const settings = await response.json();
    if (settings.external?.google === false) return "Google sign-in is disabled. Please use email instead.";
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: accountRedirect },
    });
    return error ? "Google sign-in could not start. Please try again." : null;
  } catch {
    return "Could not reach the sign-in service. Please try again later.";
  }
}
