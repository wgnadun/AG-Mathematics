import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import AuthShell from "./AuthShell";
import { useAuth } from "../auth";
import { supabase } from "../../../lib/supabase/client";
import { Loading } from "../../../components/shared/Section";

export default function PasswordHelp({ reset = false }: { reset?: boolean }) {
  const { session, loading } = useAuth();
  const [state, setState] = useState<"idle" | "busy" | "error" | "done">("idle");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || state === "busy") return;
    const value = String(new FormData(event.currentTarget).get("value"));
    setState("busy");
    try {
      const { error } = reset
        ? await supabase.auth.updateUser({ password: value })
        : await supabase.auth.resetPasswordForEmail(value.trim(), { redirectTo: window.location.origin + "/reset-password" });
      setState(error ? "error" : "done");
    } catch { setState("error"); }
  };

  return (
    <AuthShell title={reset ? "Choose a new password" : "Forgot password?"}
      subtitle={reset ? "Use at least 8 characters." : "Enter your account email to request a password reset link."}>
      {state === "done" ? (
        <p role="status" className="rounded-xl bg-green-50 p-4 text-green-800">
          {reset ? "Your password has been changed." : "If this email is registered, open the reset link from your inbox in this browser."}
        </p>
      ) : reset && loading ? <Loading /> : reset && !session ? (
        <p role="alert">This reset link is missing or expired. <Link className="text-brand" to="/forgot-password">Request a new link</Link></p>
      ) : (
        <form onSubmit={submit}>
          <label className="text-sm font-semibold" htmlFor="value">{reset ? "New password" : "Email address"}</label>
          <input className="field mt-1" required id="value" name="value" type={reset ? "password" : "email"}
            minLength={reset ? 8 : undefined} autoComplete={reset ? "new-password" : "email"} />
          {state === "error" && <p role="alert" className="mt-3 text-sm text-brand">{reset ? "Could not save your password. Try a different password or request another link." : "Could not request a link. Please try again later."}</p>}
          <button className="pill pill-solid mt-5 w-full disabled:opacity-60" disabled={!supabase || state === "busy"}>
            {state === "busy" ? "Please wait…" : reset ? "Save password" : "Send reset link"}
          </button>
        </form>
      )}
      <Link className="text-link mt-5" to={session ? "/student/dashboard" : "/login"}>{session ? "Go to dashboard" : "Back to login"}</Link>
    </AuthShell>
  );
}
