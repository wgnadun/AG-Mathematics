import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ArrowUpRight, Menu, UserRound, X } from "lucide-react";
import { BRAND, LOGO_SRC, isPagesPreview } from "../app/config/config";
import { useAuth } from "../features/auth/auth";
import UserMenu, { useAccount } from "../features/auth/components/UserMenu";

const links = [
  ["/", "Home"], ["/about", "About"], ["/classes", "Classes"], ["/schedule", "Schedule"],
  ["/results", "Results"], ["/contact", "Contact"],
] as const;

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const { session } = useAuth();
  const acc = useAccount();
  useEffect(() => { setOpen(false); }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#content" onClick={(e) => {
        e.preventDefault();
        document.getElementById("content")?.focus();
      }} className="fixed -top-24 left-4 z-50 rounded-lg bg-ink p-3 text-white focus:top-4">Skip to content</a>
      {isPagesPreview && <p className="bg-ink px-4 py-2 text-center text-xs text-white">Demo preview · Sample classes and lessons only. Sign-in, payments and messaging are disabled.</p>}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-md"
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
        onKeyDown={(e) => { if (e.key === "Escape" && open) { setOpen(false); toggle.current?.focus(); } }}>
        <div className="wrap flex h-18 items-center justify-between gap-3 lg:h-21">
          <Link to="/" aria-label={BRAND.name + " home"} onClick={() => setOpen(false)}>
            <img src={LOGO_SRC} alt={BRAND.name} className="w-35 sm:w-42 aspect-[490/150] object-contain" />
          </Link>
          <nav className="hidden gap-[clamp(1.2rem,2.2vw,2.35rem)] lg:flex" aria-label="Main">
            {links.map(([to, label]) => <NavLink key={to} to={to} className="nav-item">{label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-2 md:gap-5 xl:gap-7">
            {session ? <UserMenu /> : <>
              <Link to="/login" className="text-link hidden sm:flex"><UserRound size={18} />Student Login</Link>
              <Link to="/classes" className="pill hidden min-h-11 bg-ink px-5 text-sm text-white hover:bg-brand sm:flex">Join Classes <ArrowUpRight size={17} /></Link>
            </>}
            <button ref={toggle} className="grid size-11 place-items-center rounded-full border border-line lg:hidden" aria-label="Toggle menu" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        <nav id="mobile-nav" hidden={!open} className="pop-in absolute inset-x-0 max-h-[75dvh] overflow-y-auto border-t border-line bg-white pb-4 shadow-lg lg:hidden" aria-label="Mobile">
          <div className="wrap flex flex-col items-start" onClick={() => setOpen(false)}>
            {links.map(([to, label]) => <NavLink key={to} to={to} className="nav-item">{label}</NavLink>)}
            <Link to={session ? acc.home : "/login"} className="pill pill-solid mt-2 w-full">{session ? "My Dashboard" : "Student Login"}</Link>
          </div>
        </nav>
      </header>
      <main id="content" key={pathname} tabIndex={-1} className="page-in flex-1 focus:outline-none"><Outlet /></main>
      <footer className="border-t border-line bg-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-6 py-9 text-sm text-muted">
          <p>© {new Date().getFullYear()} {BRAND.name}</p>
          <nav className="flex flex-wrap gap-5 font-medium *:hover:text-brand" aria-label="Policies">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/refund-policy">Payment &amp; Refunds</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
