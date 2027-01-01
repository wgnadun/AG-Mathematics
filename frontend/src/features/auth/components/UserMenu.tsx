import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, LayoutDashboard, LogOut, User } from "lucide-react";
import { useAuth } from "../auth";

export function useAccount() {
  const { session, me } = useAuth();
  const meta = (session?.user.user_metadata ?? {}) as Record<string, string | undefined>;
  const email = session?.user.email ?? me?.email ?? "";
  const name = meta.full_name || meta.name || email.split("@")[0] || "Account";
  return {
    name, email,
    avatar: meta.avatar_url || meta.picture,
    home: me?.role === "admin" ? "/admin/payments" : "/student/dashboard",
    profile: me?.role === "admin" ? null : "/student/profile",
    isAdmin: me?.role === "admin",
  };
}

export function Avatar({ name, src, size = 36 }: { name: string; src?: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size };
  if (src && !failed)
    return <img src={src} alt="" style={style} className="rounded-full object-cover" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
  return <span style={style} className="grid place-items-center rounded-full bg-brand text-sm font-bold text-white" aria-hidden>{name.charAt(0).toUpperCase()}</span>;
}

export default function UserMenu() {
  const acc = useAccount();
  const { signOut } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus(); } };
    document.addEventListener("mousedown", click);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", click); document.removeEventListener("keydown", key); };
  }, [open]);

  const item = "flex items-center gap-2 px-4 py-2.5 text-sm font-semibold hover:bg-paper";
  return (
    <div ref={ref} className="relative" onBlur={(e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }}>
      <button onClick={() => setOpen(!open)} aria-label={"Account for " + acc.name} aria-expanded={open}
        className="flex h-11 items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 hover:bg-paper">
        <Avatar name={acc.name} src={acc.avatar} />
        <span className="hidden max-w-32 truncate text-sm font-semibold sm:block">{acc.name}</span>
        <ChevronDown size={16} aria-hidden />
      </button>
      {open && (
        <div className="pop-in absolute -right-12 sm:right-0 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate font-semibold">{acc.name}</p>
            <p className="truncate text-xs text-muted">{acc.email}</p>
          </div>
          <Link to={acc.home} onClick={() => setOpen(false)} className={item}><LayoutDashboard size={16} />{acc.isAdmin ? "Admin dashboard" : "My dashboard"}</Link>
          {acc.profile && <Link to={acc.profile} onClick={() => setOpen(false)} className={item}><User size={16} />My profile</Link>}
          <button onClick={async () => { setOpen(false); await signOut(); nav("/"); }} className={`${item} w-full text-brand`}><LogOut size={16} />Log out</button>
        </div>
      )}
    </div>
  );
}
