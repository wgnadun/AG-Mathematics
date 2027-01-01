import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Container, PageHeader } from "../../../components/shared/Section";
import { isPagesPreview } from "../../../app/config/config";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  email: z.string().trim().email("Enter a valid email").max(200).or(z.literal("")),
  phone: z.string().trim().max(30),
  message: z.string().trim().min(5, "Message is too short").max(2000),
});
type Form = z.infer<typeof schema>;

export default function Contact() {
  const [status, setStatus] = useState<"idle" | "sent" | "error">("idle");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: Form) => {
    setStatus("idle");
    const res = await fetch("/api/contact", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...v, email: v.email || undefined, phone: v.phone || undefined }),
    }).catch(() => null);
    if (res?.ok && (await res.json().catch(() => null))?.ok) { setStatus("sent"); reset(); } else setStatus("error");
  };

  if (isPagesPreview) return <PageHeader title="Contact" subtitle="Messaging is unavailable in this preview." />;

  return (
    <>
      <PageHeader title="Contact" subtitle="Include your email or phone number if you’d like a reply." />
      <Container>
        <form onSubmit={handleSubmit(onSubmit)} onChange={() => setStatus("idle")} className="panel mx-auto max-w-2xl space-y-5 p-5 sm:p-9" noValidate>
          {(["name", "email", "phone"] as const).map((f) => (
            <div key={f}>
              <label htmlFor={f} className="mb-1 block text-sm font-semibold capitalize">{f}{f !== "name" && <span className="font-normal text-muted normal-case"> (optional)</span>}</label>
              <input id={f} type={f === "phone" ? "tel" : f === "email" ? "email" : "text"} autoComplete={f === "phone" ? "tel" : f} required={f === "name"} aria-describedby={errors[f] && f + "-error"} className="field" {...register(f)} aria-invalid={!!errors[f]} />
              {errors[f] && <p id={f + "-error"} role="alert" className="mt-1 text-sm text-brand">{errors[f]?.message}</p>}
            </div>
          ))}
          <div>
            <label htmlFor="message" className="mb-1 block text-sm font-semibold">Message</label>
            <textarea id="message" required maxLength={2000} aria-invalid={!!errors.message} aria-describedby={errors.message && "message-error"} rows={5} className="field h-auto py-3" {...register("message")} />
            {errors.message && <p id="message-error" role="alert" className="mt-1 text-sm text-brand">{errors.message.message}</p>}
          </div>
          <button disabled={isSubmitting} className="pill pill-solid disabled:opacity-60">{isSubmitting ? "Sending…" : "Send message"}</button>
          {status === "sent" && <p role="status" className="text-sm text-green-700">Thank you — your message was sent.</p>}
          {status === "error" && <p role="alert" className="text-sm text-brand">Could not send. Please try again.</p>}
        </form>
      </Container>
    </>
  );
}
