import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase/client";
import { api } from "../../lib/api/client";

type Me = { id: string; email: string; role: "student" | "admin" };
type Ctx = {
  session: Session | null; me: Me | null; loading: boolean; needsProfile: boolean;
  profileDone: () => void; signOut: () => Promise<void>;
};
const AuthContext = createContext<Ctx>({
  session: null, me: null, loading: true, needsProfile: false, profileDone: () => {}, signOut: async () => {},
});
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); if (!data.session) setLoading(false); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (!s) { setMe(null); setNeedsProfile(false); setLoading(false); }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Role comes from OUR backend (database), never from the token.
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    (async () => {
      try {
        const { user } = await api<{ user: Me }>("/me");
        let missing = false;
        if (user.role === "student") {
          const { profile } = await api<{ profile: { grade?: string | null } | null }>("/student/profile");
          // Only students with NO profile at all are sent to the setup form.
          // Existing students (even without a grade) go straight to the dashboard.
          if (!profile) {
            // Email sign-up carries the full profile in metadata; Google sign-up does not.
            const m = session.user.user_metadata as Record<string, unknown>;
            if (m.full_name && m.phone && m.grade) {
              try {
                await api("/student/profile", {
                  method: "PUT",
                  body: JSON.stringify({ fullName: m.full_name, phone: m.phone, school: m.school || undefined, grade: m.grade, consent: true }),
                });
              } catch { missing = true; }
            } else missing = true;
          }
        }
        if (!cancelled) { setMe(user); setNeedsProfile(missing); }
      } catch { if (!cancelled) setMe(null); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [session]);

  const signOut = async () => { await supabase?.auth.signOut(); };
  return (
    <AuthContext.Provider value={{ session, me, loading, needsProfile, profileDone: () => setNeedsProfile(false), signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

/** UX gate only — the API enforces real authorization. */
export function RequireRole({ role }: { role: "student" | "admin" }) {
  const { session, me, loading, needsProfile } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <div className="p-8 text-muted">Loading…</div>;
  if (!session) return <Navigate to="/login" replace />;
  if (!me) return <div className="p-8 text-brand" role="alert">Could not reach the server. Please try again.</div>;
  if (me.role !== role) return <Navigate to={me.role === "admin" ? "/admin/payments" : "/student/dashboard"} replace />;
  if (role === "student" && needsProfile && pathname !== "/complete-profile") return <Navigate to="/complete-profile" replace />;
  return <Outlet />;
}
