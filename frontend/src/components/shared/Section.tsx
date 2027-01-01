import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="graph-paper border-b border-line">
      <div className="bg-linear-to-r from-white via-white/90 to-transparent">
        <div className="wrap py-10 md:py-15">
          <h1 className="display text-4xl sm:text-6xl">{title}<span className="text-brand">.</span></h1>
          {subtitle && <p className="mt-3 max-w-2xl text-muted">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

export function Container({ children }: { children: ReactNode }) {
  return <div className="wrap py-8 sm:py-11">{children}</div>;
}

export function EmptyState({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="panel px-5 py-10 text-center sm:py-14">
      <Inbox aria-hidden className="mx-auto mb-4 size-12 rounded-2xl bg-red-50 p-3 text-brand" />
      <div role="status">
        <p className="text-lg font-semibold tracking-tight">{title}</p>
        <p className="mx-auto mt-1 max-w-lg text-sm leading-relaxed text-muted">{text}</p>
      </div>
      {children}
    </div>
  );
}

export function Loading() {
  return (
    <div role="status" className="animate-pulse space-y-4 py-6">
      <span className="sr-only">Loading…</span>
      <div className="h-7 w-1/3 rounded-lg bg-line" />
      <div className="h-4 w-2/3 rounded-lg bg-line" />
      <div className="h-36 rounded-2xl bg-paper" />
    </div>
  );
}
