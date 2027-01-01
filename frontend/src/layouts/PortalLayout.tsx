import { useRef, useState } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { LogOut, Menu, X, LayoutDashboard, Library, Receipt, UserRound, Users, BookOpen, CalendarDays, ChartColumn, MonitorPlay } from "lucide-react";
import { useAuth } from "../features/auth/auth";
import { BRAND, LOGO_SRC } from "../app/config/config";

const icons = {
  dashboard: LayoutDashboard, classes: CalendarDays, payments: Receipt, profile: UserRound,
  students: Users, courses: BookOpen, recordings: MonitorPlay, revenue: ChartColumn,
};

export type NavItem = { to: string; label: string };

export default function PortalLayout({ title, items }: { title: string; items: NavItem[] }) {
  const { me, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-auto lg:border-r lg:border-b-0"
        onKeyDown={e => { if (e.key === "Escape") { setOpen(false); toggle.current?.focus(); } }}>
        <div className="flex items-center justify-between px-5 py-4 lg:p-7">
          <Link to="/" aria-label={BRAND.name + " home"}><img src={LOGO_SRC} alt="" className="w-36 lg:w-42" /></Link>
          <button className="grid size-11 place-items-center lg:hidden" ref={toggle} aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <div className={(open ? "flex" : "hidden") + " flex-1 flex-col p-4 pt-0 lg:flex"}>
          <p className="eyebrow mb-4 px-3">{title} portal</p>
          <nav className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1" aria-label={title + " navigation"}>
            {items.map(({ to, label }) => {
              const Icon = icons[to.split("/").pop() as keyof typeof icons] ?? Library;
              return (
                <NavLink key={to} to={to} onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-paper aria-[current=page]:bg-red-50 aria-[current=page]:text-brand">
                  <Icon size={18} className="shrink-0" />{label}
                </NavLink>
              );
            })}
          </nav>
          <div className="mt-auto p-3 pt-7 text-sm">
            <p className="truncate text-muted">{me?.email}</p>
            <button onClick={signOut} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-brand"><LogOut size={16} />Log out</button>
          </div>
        </div>
      </aside>
      <main key={pathname} tabIndex={-1} className="page-in p-4 py-8 focus:outline-none sm:p-8 xl:p-12 [&>div]:mx-auto"><Outlet /></main>
    </div>
  );
}
