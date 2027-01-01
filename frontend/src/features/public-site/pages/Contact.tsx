import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Container, PageHeader } from "../../../components/shared/Section";
import { isPagesPreview } from "../../../app/config/config";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email").or(z.literal("")),
  phone: z.string().trim().max(30),
  message: z.string().trim().min(5, "Message is too short").max(2000),
});
type Form = z.infer<typeof schema>;

export default function Contact() {
  const [status, setStatus] = useState<"idle" | "sent" | "error">("idle");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) });
  const input = "h-12 w-full rounded-lg border border-line px-3 focus:outline-2 focus:outline-brand";

  const onSubmit = async (v: Form) => {
    const res = await fetch("/api/contact", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...v, email: v.email || undefined, phone: v.phone || undefined }),
    }).catch(() => null);
    if (res?.ok) { setStatus("sent"); reset(); } else setStatus("error");
  };

  if (isPagesPreview) return <PageHeader title="Contact" subtitle="Messaging is unavailable in this preview." />;

  return (
    <>
      <PageHeader title="Contact" subtitle="Send an inquiry and we will get back to you." />
      <Container>
        <form onSubmit={handleSubmit(onSubmit)} className="max-w-xl space-y-4" noValidate>
          {(["name", "email", "phone"] as const).map((f) => (
            <div key={f}>
              <label htmlFor={f} className="mb-1 block text-sm font-semibold capitalize">{f}</label>
              <input id={f} className={input} {...register(f)} aria-invalid={!!errors[f]} />
              {errors[f] && <p role="alert" className="mt-1 text-sm text-brand">{errors[f]?.message}</p>}
            </div>
          ))}
          <div>
            <label htmlFor="message" className="mb-1 block text-sm font-semibold">Message</label>
            <textarea id="message" rows={5} className={`${input} h-auto py-3`} {...register("message")} />
            {errors.message && <p role="alert" className="mt-1 text-sm text-brand">{errors.message.message}</p>}
          </div>
          <button disabled={isSubmitting} className="h-12 rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-hover disabled:opacity-60">{isSubmitting ? "Sending…" : "Send message"}</button>
          {status === "sent" && <p role="status" className="text-sm text-green-700">Thank you — your message was sent.</p>}
          {status === "error" && <p role="alert" className="text-sm text-brand">Could not send. Please try again.</p>}
        </form>
      </Container>
    </>
  );
}
