import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GRADES } from "@ag/shared";
import AuthShell from "./AuthShell";
import { supabase } from "../../../lib/supabase/client";
import GoogleButton from "../components/GoogleButton";

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().regex(/^(\+94|0)\d{9}$/, "Enter a Sri Lankan number, e.g. 0771234567"),
  school: z.string().trim().max(120).optional(),
  grade: z.enum(GRADES, { errorMap: () => ({ message: "Select your grade" }) }),
  password: z.string().min(8, "At least 8 characters"),
  confirm: z.string(),
  consent: z.literal(true, { errorMap: () => ({ message: "Consent is required" }) }),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });
type In = z.input<typeof schema>;
type Out = z.output<typeof schema>;

export default function Register() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<In, unknown, Out>({ resolver: zodResolver(schema) });
  const input = "h-12 w-full rounded-lg border border-line px-3 focus:outline-2 focus:outline-brand";

  const onSubmit = async (v: Out) => {
    if (!supabase) return setMsg({ ok: false, text: "Registration is not available yet." });
    const { error } = await supabase.auth.signUp({
      email: v.email, password: v.password,
      // Profile is created server-side from this metadata on first login (Phase 3).
      options: { data: { full_name: v.fullName, phone: v.phone, school: v.school, grade: v.grade, consent_at: new Date().toISOString() } },
    });
    setMsg(error ? { ok: false, text: "Could not create the account. Please check your details." } : { ok: true, text: "Account created. Check your email to verify, then log in." });
  };

  const field = (id: keyof In, label: string, type = "text", extra = {}) => (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <input id={id} type={type} className={input} {...register(id as never)} {...extra} />
      {errors[id] && <p role="alert" className="mt-1 text-sm text-brand">{String(errors[id]?.message)}</p>}
    </div>
  );

  return (
    <AuthShell title="Create your account" subtitle="Register as a student.">
      <GoogleButton label="Sign up with Google" />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {field("fullName", "Full name", "text", { autoComplete: "name" })}
        {field("email", "Email address", "email", { autoComplete: "email" })}
        {field("phone", "Phone number", "tel", { autoComplete: "tel" })}
        {field("school", "School (optional)")}
        <div>
          <label htmlFor="grade" className="mb-1 block text-sm font-semibold">Grade</label>
          <select id="grade" defaultValue="" className={input} {...register("grade")}>
            <option value="" disabled>Select your grade…</option>
            {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          {errors.grade && <p role="alert" className="mt-1 text-sm text-brand">{errors.grade.message}</p>}
        </div>
        {field("password", "Password", "password", { autoComplete: "new-password" })}
        {field("confirm", "Confirm password", "password", { autoComplete: "new-password" })}
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-brand" {...register("consent")} />
          <span>I agree to the <Link to="/privacy" className="font-semibold text-brand">Privacy Policy</Link> and <Link to="/terms" className="font-semibold text-brand">Terms</Link>.</span>
        </label>
        {errors.consent && <p role="alert" className="text-sm text-brand">{errors.consent.message}</p>}
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-green-700" : "text-brand"}`}>{msg.text}</p>}
        <button disabled={isSubmitting} className="h-12 w-full rounded-full bg-brand font-semibold text-white hover:bg-brand-hover disabled:opacity-60">{isSubmitting ? "Creating…" : "Create account"}</button>
        <p className="text-center text-sm text-muted">Already registered? <Link to="/login" className="font-semibold text-brand">Log in</Link></p>
      </form>
    </AuthShell>
  );
}
