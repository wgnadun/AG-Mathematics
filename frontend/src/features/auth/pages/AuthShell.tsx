import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Sigma } from "lucide-react";
import { BRAND, LOGO_SRC, isPagesPreview } from "../../../app/config/config";
import { authConfigured } from "../../../lib/supabase/client";

/** Desktop: dark brand panel + white form. Mobile: compact centered form. */
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-white lg:flex">
        <Sigma aria-hidden className="absolute -right-10 top-10 h-96 w-96 text-white/5" />
        {/* The logo has black lettering, so it sits on a white card on the dark panel */}
        <Link to="/" aria-label={`${BRAND.name} - home`} className="w-fit rounded-2xl border border-line bg-white px-4 py-3"><img src={LOGO_SRC} alt={BRAND.name} className="h-12 w-auto" /></Link>
        <div>
          {/* Teacher photo goes here once supplied */}
          <p className="max-w-md display text-4xl normal-case">Every great result starts with a clear understanding.</p>
        </div>
        <p className="text-sm text-white/50">Mathematics · Grades 6 to 11</p>
      </aside>
      <section className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <Link to="/" aria-label={`${BRAND.name} - home`} className="mb-8 block lg:hidden"><img src={LOGO_SRC} alt={BRAND.name} className="h-10 w-auto" /></Link>
          <h1 className="page-title">{title}</h1>
          <p className="mt-1 text-muted">{isPagesPreview ? "Student accounts are unavailable in this preview." : subtitle}</p>
          {!isPagesPreview && !authConfigured && (
            <p role="status" className="mt-4 rounded-lg bg-paper p-3 text-sm text-muted">Sign-in is not connected yet — Supabase keys have not been configured.</p>
          )}
          <div className="mt-6">{isPagesPreview ? <Link to="/classes" className="pill pill-solid">Browse classes</Link> : children}</div>
        </div>
      </section>
    </div>
  );
}
