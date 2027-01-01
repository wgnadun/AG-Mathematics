import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { dashboardPath, supabase } from "../../lib/supabase/client";
import { Container, Loading } from "../../components/shared/Section";
import { api, ApiError } from "../../lib/api/client";

type Me = { id: string; email: string; role: "student" | "admin" };
type Account = { me: Me; needsProfile: boolean };
type Ctx = {
  session: Session | null; me: Me | null; loading: boolean; needsProfile: boolean;
  error: string; retry: () => void; profileDone: () => void; signOut: () => Promise<void>;
};
const AuthContext = createContext<Ctx | null>(null);
export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("AuthProvider is missing");
  return auth;
}

// Capture the destination before the SDK consumes the authorization code.
function callbackType() {
  if (!supabase || !["/", dashboardPath, "/login", "/register", "/reset-password"].includes(window.location.pathname)) return null;
  const params = new URLSearchParams(window.location.hash.slice(1));
  const query = new URLSearchParams(window.location.search);
  if (params.has("error") || params.has("error_description") || params.has("error_code") || query.has("error")) return "error";
  if (!params.has("access_token") && !query.has("code")) return null;
  return params.get("type") === "recovery" || window.location.pathname === "/reset-password" ? "recovery" : "signin";
}
const initialCallback = callbackType();

async function loadAccount(user: Session["user"], signal: AbortSignal): Promise<Account> {
  const { user: me } = await api<{ user: Me }>("/me", { signal });
  if (me.id !== user.id) throw new Error("Session changed");
  if (me.role === "admin") return { me, needsProfile: false };

  const { profile } = await api<{ profile: { grade?: string | null } | null }>("/student/profile", { signal });
  if (profile) return { me, needsProfile: false };

  // Only email registration supplies the full form, including consent.
  const m = user.user_metadata;
  if (m.full_name && m.phone && m.grade && m.consent_at) {
    try {
      await api("/student/profile", {
        method: "PUT", signal,
        body: JSON.stringify({ fullName: m.full_name, phone: m.phone, school: m.school || undefined, grade: m.grade, consent: true }),
      });
      return { me, needsProfile: false };
    } catch (err) {
      if (!(err instanceof ApiError && err.code === "invalid_input")) throw err;
    }
  }
  return { me, needsProfile: true };
}

function accountError(err: unknown) {
  if (err instanceof ApiError) {
    if (err.code === "account_removed") return "This account has been removed. Please contact the administrator.";
    if (err.code === "account_conflict") return "This email is linked to another account. Please contact the administrator.";
    if (err.status === 401) return "Your session could not be verified. Try signing in again.";
  }
  return "We couldn’t load your account. Please check your connection and retry.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null);
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [returning, setReturning] = useState(!!initialCallback);

  useEffect(() => {
    if (!supabase) return;
    // INITIAL_SESSION includes URL restoration. A second getSession() races
    // subsequent sign-in and sign-out events.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(current => current && current.access_token === next?.access_token ? current : next);
      if (!next) { setAccount(null); setError(""); }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!returning || session === undefined || !supabase) return;
    let active = true;
    supabase.auth.initialize().then(({ error }) => {
      if (!active) return;
      // The site's root can also receive the callback if the provider uses its fallback URL.
      // An unconsumed code means this browser could not exchange it. Never
      // treat a previously stored session as a successful callback.
      const unconsumed = new URLSearchParams(window.location.search).has("code");
      const destination = initialCallback === "error" || unconsumed || error || !session
        ? "/login?auth=failed"
        : initialCallback === "recovery" ? "/reset-password" : dashboardPath;
      // The router mounts only after the SDK has consumed the callback.
      window.history.replaceState(null, "", destination);
      setReturning(false);
    });
    return () => { active = false; };
  }, [returning, session]);

  useEffect(() => {
    if (!session || returning) return;
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    loadAccount(session.user, signal)
      .then(result => { if (!signal.aborted) setAccount(result); })
      .catch(err => {
        if (!signal.aborted) { setAccount(null); setError(accountError(err)); }
      });
    return () => controller.abort();
  }, [session, attempt, returning]);

  const current = account?.me.id === session?.user.id ? account : null;
  const loading = session === undefined || (!!session && !current && !error);
  const retry = () => { setError(""); setAttempt(n => n + 1); };
  const profileDone = () => setAccount(value => value && { ...value, needsProfile: false });
  const signOut = async () => {
    const result = await supabase?.auth.signOut();
    if (result?.error) setError("Could not sign out. Please try again.");
  };

  if (returning) return <Container><Loading /></Container>;
  return (
    <AuthContext.Provider value={{ session: session ?? null, me: current?.me ?? null, loading,
      needsProfile: current?.needsProfile ?? false, error, retry, profileDone, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

/** UX gate only — the API enforces real authorization. */
export function RequireRole({ role }: { role: Me["role"] }) {
  const { session, me, loading, needsProfile, error, retry, signOut } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <Container><Loading /></Container>;
  if (!session) return <Navigate to="/login" replace />;
  if (!me || error) return (
    <main className="grid min-h-dvh place-items-center p-5">
      <div className="panel max-w-md p-7">
        <h1 className="page-title">Account unavailable</h1>
        <p className="my-5 text-muted" role="alert">{error}</p>
        <div className="flex flex-wrap gap-3">
          <button className="pill pill-solid" onClick={retry}>Retry</button>
          <button className="pill pill-outline" onClick={signOut}>Log out</button>
          <Link className="text-link" to="/">Home</Link>
        </div>
      </div>
    </main>
  );
  if (me.role !== role) return <Navigate to={me.role === "admin" ? "/admin/payments" : dashboardPath} replace />;
  if (role === "student" && needsProfile && pathname !== "/complete-profile") return <Navigate to="/complete-profile" replace />;
  return <Outlet />;
}
