import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GRADES } from "@ag/shared";
import AuthShell from "./AuthShell";
import { api } from "../../../lib/api/client";
import { useAuth } from "../auth";

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  phone: z.string().trim().regex(/^(\+94|0)\d{9}$/, "Enter a Sri Lankan number, e.g. 0771234567"),
  school: z.string().trim().max(120).optional(),
  grade: z.enum(GRADES, { errorMap: () => ({ message: "Select your grade" }) }),
  consent: z.literal(true, { errorMap: () => ({ message: "Consent is required" }) }),
});
type In = z.input<typeof schema>;
type Out = z.output<typeof schema>;

export default function CompleteProfile() {
  const { session, profileDone } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState("");
  // true when a profile already exists (an older account that only lacks a grade)
  const [existing, setExisting] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<In, unknown, Out>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: session?.user.user_metadata?.full_name ?? session?.user.user_metadata?.name ?? "" },
  });
  // Reuse what is already saved so existing students only have to choose a grade.
  useEffect(() => {
    api<{ profile: { fullName: string; phone: string; school: string | null; grade: string | null } | null }>("/student/profile")
      .then(({ profile }) => {
        if (!profile) return;
        setExisting(true);
        reset({
          fullName: profile.fullName, phone: profile.phone, school: profile.school ?? "",
          ...(profile.grade ? { grade: profile.grade as In["grade"] } : {}),
          consent: true, // consent was already given when the profile was created
        });
      })
      .catch(() => {});
  }, [reset]);


  const onSubmit = async (v: Out) => {
    setError("");
    try {
      await api("/student/profile", { method: "PUT", body: JSON.stringify(v) });
      profileDone();
      nav("/student/dashboard", { replace: true });
    } catch { setError("Could not save your details. Please try again."); }
  };

  const field = (id: "fullName" | "phone" | "school", label: string, type = "text") => (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <input id={id} type={type} className="field" aria-invalid={!!errors[id]} aria-describedby={errors[id] && id + "-error"} {...register(id)} />
      {errors[id] && <p id={id + "-error"} role="alert" className="mt-1 text-sm text-brand">{String(errors[id]?.message)}</p>}
    </div>
  );

  return (
    <AuthShell title={existing ? "Choose your grade" : "One last step"} subtitle={existing ? "We now organise classes by grade. Pick yours to continue — you will only be asked once." : "Tell us a little about you to finish setting up."}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {field("fullName", "Full name")}
        {field("phone", "Phone number", "tel")}
        {field("school", "School (optional)")}
        <div>
          <label htmlFor="grade" className="mb-1 block text-sm font-semibold">Grade</label>
          <select id="grade" defaultValue="" className="field" aria-invalid={!!errors.grade} aria-describedby={errors.grade && "grade-error"} {...register("grade")}>
            <option value="" disabled>Select your grade…</option>
            {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          {errors.grade && <p id="grade-error" role="alert" className="mt-1 text-sm text-brand">{errors.grade.message}</p>}
        </div>
        {existing ? (
          <input type="checkbox" className="hidden" tabIndex={-1} aria-hidden {...register("consent")} />
        ) : (
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-brand" aria-invalid={!!errors.consent} aria-describedby={errors.consent && "consent-error"} {...register("consent")} />
            <span>I agree to the <Link className="font-semibold text-brand" to="/privacy">Privacy Policy</Link> and <Link className="font-semibold text-brand" to="/terms">Terms</Link>.</span>
          </label>
        )}
        {errors.consent && <p id="consent-error" role="alert" className="text-sm text-brand">{errors.consent.message}</p>}
        {error && <p role="alert" className="text-sm text-brand">{error}</p>}
        <button disabled={isSubmitting} className="h-12 w-full rounded-full bg-brand font-semibold text-white hover:bg-brand-hover disabled:opacity-60">{isSubmitting ? "Saving…" : "Continue"}</button>
      </form>
    </AuthShell>
  );
}
