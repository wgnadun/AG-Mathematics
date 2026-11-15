import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import AuthShell from "./AuthShell";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";

const thisYear = new Date().getFullYear();
const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  phone: z.string().trim().regex(/^(\+94|0)\d{9}$/, "Enter a Sri Lankan number, e.g. 0771234567"),
  school: z.string().trim().max(120).optional(),
  alYear: z.coerce.number().int().min(thisYear).max(thisYear + 5),
  consent: z.literal(true, { errorMap: () => ({ message: "Consent is required" }) }),
});
type In = z.input<typeof schema>;
type Out = z.output<typeof schema>;

export default function CompleteProfile() {
  const { session, profileDone } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<In, unknown, Out>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: (session?.user.user_metadata?.full_name as string) ?? "", alYear: thisYear + 1 },
  });
  const input = "h-12 w-full rounded-lg border border-line px-3 focus:outline-2 focus:outline-brand";

  const onSubmit = async (v: Out) => {
    setError("");
    try {
      await api("/student/profile", { method: "PUT", body: JSON.stringify(v) });
      profileDone();
      nav("/student/dashboard", { replace: true });
    } catch { setError("Could not save your details. Please try again."); }
  };

  const field = (id: "fullName" | "phone" | "school" | "alYear", label: string, type = "text") => (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <input id={id} type={type} className={input} {...register(id)} />
      {errors[id] && <p role="alert" className="mt-1 text-sm text-brand">{String(errors[id]?.message)}</p>}
    </div>
  );

  return (
    <AuthShell title="One last step" subtitle="Tell us a little about you to finish setting up.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {field("fullName", "Full name")}
        {field("phone", "Phone number", "tel")}
        {field("school", "School (optional)")}
        {field("alYear", "A/L examination year", "number")}
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-brand" {...register("consent")} />
          <span>I agree to the Privacy Policy and Terms.</span>
        </label>
        {errors.consent && <p role="alert" className="text-sm text-brand">{errors.consent.message}</p>}
        {error && <p role="alert" className="text-sm text-brand">{error}</p>}
        <button disabled={isSubmitting} className="h-12 w-full rounded-lg bg-brand font-semibold text-white hover:bg-brand-hover disabled:opacity-60">{isSubmitting ? "Saving…" : "Continue"}</button>
      </form>
    </AuthShell>
  );
}
