import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BRAND, LOGO_SRC, isPagesPreview } from "../../../app/config/config";
import { authConfigured } from "../../../lib/supabase/client";
import Surface from "../../public-site/Surface";

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main tabIndex={-1} className="page-in focus:outline-none grid min-h-dvh bg-white lg:[@media(min-height:520px)]:grid-cols-2">
      <aside className="graph-paper sticky top-0 hidden h-dvh flex-col items-start justify-between gap-6 overflow-hidden border-r border-line p-12 lg:[@media(min-height:520px)]:flex">
        <Link to="/" aria-label={BRAND.name + " home"}><img src={LOGO_SRC} alt={BRAND.name} className="w-44" /></Link>
        <div className="w-[min(60vh,92%)] self-center"><Surface /></div>
        <p className="eyebrow kicker">{BRAND.tagline}</p>
      </aside>
      <section className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <Link to="/" aria-label={BRAND.name + " home"} className="mb-10 block w-fit lg:[@media(min-height:520px)]:hidden"><img src={LOGO_SRC} alt={BRAND.name} className="w-40" /></Link>
          <h1 className="page-title">{title}<span className="text-brand">.</span></h1>
          <p className="mt-2 text-muted">{isPagesPreview ? "Student accounts are unavailable in this preview." : subtitle}</p>
          {!isPagesPreview && !authConfigured && (
            <p role="status" className="mt-4 rounded-lg bg-paper p-3 text-sm text-muted">Student accounts are currently unavailable.</p>
          )}
          <div className="mt-7">{isPagesPreview ? <Link to="/classes" className="pill pill-solid">Browse classes</Link> : children}</div>
        </div>
      </section>
    </main>
  );
}
