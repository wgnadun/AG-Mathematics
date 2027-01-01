import { NavLink, Outlet, Link } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../features/auth/auth";
import { BRAND, LOGO_SRC } from "../app/config/config";

export type NavItem = { to: string; label: string };

export default function PortalLayout({ title, items }: { title: string; items: NavItem[] }) {
  const { me, signOut } = useAuth();
  const cls = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${isActive ? "bg-brand text-white" : "text-muted hover:bg-paper hover:text-ink"}`;
  return (
    <div className="min-h-screen bg-cream md:grid md:grid-cols-[240px_1fr]">
      <aside className="border-b border-line bg-white md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-3" aria-label={`${BRAND.name} - home`}>
            <img src={LOGO_SRC} alt="" className="h-8 w-auto shrink-0" />
            <span className="eyebrow truncate border-l border-line pl-3 !text-ink">{title}</span>
          </Link>
          <button onClick={signOut} className="grid h-11 w-11 place-items-center md:hidden" aria-label="Log out"><LogOut size={18} /></button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible" aria-label={`${title} navigation`}>
          {items.map((i) => <NavLink key={i.to} to={i.to} className={cls}>{i.label}</NavLink>)}
        </nav>
        <div className="hidden px-4 py-4 text-xs text-muted md:block">
          <p className="truncate">{me?.email}</p>
          <button onClick={signOut} className="mt-2 inline-flex items-center gap-2 font-semibold text-ink hover:text-brand"><LogOut size={14} />Log out</button>
        </div>
      </aside>
      <main className="p-4 md:p-8"><Outlet /></main>
    </div>
  );
}
