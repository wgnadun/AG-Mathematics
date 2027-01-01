import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import AuthShell from "./AuthShell";
import { supabase } from "../../../lib/supabase/client";
import GoogleButton from "../components/GoogleButton";

const schema = z.object({ email: z.string().trim().email("Enter a valid email"), password: z.string().min(1, "Enter your password") });
type Form = z.infer<typeof schema>;

export default function Login() {
  const nav = useNavigate();
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) });
  const input = "h-12 w-full rounded-lg border border-line px-3 focus:outline-2 focus:outline-brand";

  const onSubmit = async (v: Form) => {
    setError("");
    if (!supabase) return setError("Sign-in is not available yet.");
    const { error } = await supabase.auth.signInWithPassword(v);
    if (error) return setError("Incorrect email or password.");
    nav("/student/dashboard");
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to your student account.">
      <GoogleButton label="Log in with Google" />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-semibold">Email</label>
          <input id="email" type="email" autoComplete="email" className={input} {...register("email")} />
          {errors.email && <p role="alert" className="mt-1 text-sm text-brand">{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-semibold">Password</label>
          <div className="relative">
            <input id="password" type={show ? "text" : "password"} autoComplete="current-password" className={`${input} pr-12`} {...register("password")} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-0 top-0 grid h-12 w-12 place-items-center text-muted">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {errors.password && <p role="alert" className="mt-1 text-sm text-brand">{errors.password.message}</p>}
        </div>
        <div className="text-right text-sm"><Link to="/forgot-password" className="font-semibold text-brand">Forgot password?</Link></div>
        {error && <p role="alert" className="text-sm text-brand">{error}</p>}
        <button disabled={isSubmitting} className="h-12 w-full rounded-full bg-brand font-semibold text-white hover:bg-brand-hover disabled:opacity-60">{isSubmitting ? "Logging in…" : "Log in"}</button>
        <p className="text-center text-sm text-muted">New student? <Link to="/register" className="font-semibold text-brand">Create an account</Link></p>
      </form>
    </AuthShell>
  );
}
