import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { LogIn, Menu, X } from "lucide-react";
import { BRAND, LOGO_SRC, isPagesPreview } from "../app/config/config";
import { useAuth } from "../features/auth/auth";
import UserMenu, { useAccount } from "../features/auth/components/UserMenu";

const links = [
  ["/", "Home"], ["/about", "About"], ["/classes", "Classes"], ["/schedule", "Schedule"],
  ["/results", "Results"], ["/contact", "Contact"],
] as const;

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { session } = useAuth();
  const acc = useAccount();
  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm ${isActive ? "font-semibold text-ink" : "text-muted hover:text-ink"}`;
  return (
    <div className="flex min-h-screen flex-col">
      {isPagesPreview && <p className="bg-ink px-4 py-2 text-center text-sm text-white">Demo preview · Browse sample classes and lessons. Sign-in, payments and messaging are disabled.</p>}
      <header className="sticky top-0 z-30 bg-cream/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" aria-label={`${BRAND.name} - home`}><img src={LOGO_SRC} alt={BRAND.name} className="h-10 w-auto md:h-11" /></Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} className={linkCls}>{label}</NavLink>)}
            <div className="ml-2">
              {session ? <UserMenu /> : (
                <div className="flex items-center gap-2">
                  <Link to="/login" className="pill pill-outline !h-10 !px-4"><LogIn size={16} />Student Login</Link>
                  <Link to="/classes" className="pill pill-solid !h-10 !px-4">Join Classes</Link>
                </div>
              )}
            </div>
          </nav>
          <button className="grid h-11 w-11 place-items-center md:hidden" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <nav className="flex flex-col border-t border-line bg-cream px-4 py-2 md:hidden" aria-label="Mobile">
            {links.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} className={linkCls} onClick={() => setOpen(false)}>{label}</NavLink>)}
            {session ? (
              <>
                <Link to={acc.home} onClick={() => setOpen(false)} className="pill my-1 bg-ink text-white">{acc.name} · Dashboard</Link>
              </>
            ) : (
              <Link to="/login" onClick={() => setOpen(false)} className="pill pill-solid my-2">Student Login</Link>
            )}
          </nav>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="bg-ink text-white/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} {BRAND.name}</p>
          <div className="flex flex-wrap gap-4">
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/refund-policy" className="hover:text-white">Payment &amp; Refunds</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
