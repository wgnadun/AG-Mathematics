import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import { GRADES } from "@ag/shared";
import { api, ApiError } from "../../../lib/api/client";
import { EmptyState } from "../../../components/shared/Section";

type Student = {
  id: string; email: string; fullName: string | null; phone: string | null;
  school: string | null; grade: string | null; createdAt: string; activeEnrollments: number;
};
type Page = { data: Student[]; total: number; page: number; size: number };

const addErrors: Record<string, string> = {
  email_exists: "A user with this email already exists.",
  not_configured: "Adding users is not enabled yet: the Supabase secret key has not been set on the server.",
  weak_password: "That password is too weak. Use a longer, less common one.",
  invalid_input: "Please check the details. Phone must be like 0771234567 and a grade (6 to 11) must be selected.",
};

export default function AdminStudents() {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<Page | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    setRes(null);
    api<Page>(`/admin/students?q=${encodeURIComponent(query)}&page=${page}`).then(setRes)
      .catch(() => { setRes({ data: [], total: 0, page: 1, size: 25 }); setMsg({ ok: false, text: "Could not load students." }); });
  }, [query, page]);
  useEffect(load, [load]);

  const remove = async (s: Student) => {
    if (!confirm(`Remove ${s.fullName ?? s.email}?\n\nThey will lose access immediately and their personal profile is deleted. Payment records are kept for accounting.`)) return;
    try {
      const r = await api<{ authAccountDeleted: boolean }>(`/admin/students/${s.id}`, { method: "DELETE" });
      setMsg({ ok: true, text: r.authAccountDeleted ? "Student removed." : "Student removed and blocked. Their sign-in account could not be deleted (Supabase secret key not set), but they cannot access the site." });
      load();
    } catch (e) { setMsg({ ok: false, text: (e as ApiError).code === "cannot_remove_self" ? "You cannot remove yourself." : "Could not remove the student." }); }
  };

  const pages = res ? Math.max(1, Math.ceil(res.total / res.size)) : 1;
  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Students {res && <span className="text-base font-normal text-muted">({res.total})</span>}</h1>
        <button onClick={() => { setAdding(true); setMsg(null); }} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-4 font-semibold text-white hover:bg-brand-hover"><Plus size={18} />Add student</button>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(q.trim()); }} className="mt-4 flex gap-2" role="search">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-3.5 text-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or phone" aria-label="Search students" className="h-11 w-full rounded-lg border border-line bg-white pl-9 pr-3" />
        </div>
        <button className="h-11 rounded-full bg-ink px-4 font-semibold text-white">Search</button>
      </form>

      {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-4 rounded-lg p-3 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{msg.text}</p>}

      <div className="mt-4 space-y-3">
        {res === null && <div className="h-24 animate-pulse rounded-2xl border border-line bg-white" />}
        {res?.data.length === 0 && <EmptyState title="No students found" text={query ? "Try a different search." : "Students appear here after they register, or add one manually."} />}
        {res?.data.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
            <div className="min-w-0">
              <p className="truncate font-semibold">{s.fullName ?? <span className="text-muted">Profile not completed</span>}</p>
              <p className="truncate text-sm text-muted">{s.email}{s.phone ? ` · ${s.phone}` : ""}</p>
              <p className="text-xs text-muted">{s.grade ?? "No grade"}{s.school ? ` · ${s.school}` : ""} · joined {new Date(s.createdAt).toLocaleDateString("en-LK", { timeZone: "Asia/Colombo" })}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-semibold">{s.activeEnrollments} active {s.activeEnrollments === 1 ? "class" : "classes"}</span>
              <button onClick={() => remove(s)} aria-label={`Remove ${s.fullName ?? s.email}`} className="grid h-10 w-10 place-items-center rounded-full border border-line text-brand hover:bg-red-50"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="h-10 rounded-full bg-white px-4 font-semibold disabled:opacity-50">Previous</button>
          <span>Page {page} of {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="h-10 rounded-full bg-white px-4 font-semibold disabled:opacity-50">Next</button>
        </div>
      )}

      {adding && <AddStudent onClose={() => setAdding(false)} onDone={(text) => { setAdding(false); setMsg({ ok: true, text }); load(); }} />}
    </div>
  );
}

function AddStudent({ onClose, onDone }: { onClose: () => void; onDone: (m: string) => void }) {
  const [f, setF] = useState({ fullName: "", email: "", phone: "", school: "", grade: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); };
    document.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [busy, onClose]);

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      await api("/admin/students", { method: "POST", body: JSON.stringify({ ...f, school: f.school || undefined }) });
      onDone(`Student added. Share the email and password with ${f.fullName} so they can log in.`);
    } catch (x) { setErr(addErrors[(x as ApiError).code] ?? "Could not add the student."); setBusy(false); }
  };

  const inp = "mt-1 h-12 w-full rounded-lg border border-line px-3";
  const lbl = "block text-sm font-semibold";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="add-title" className="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between">
          <h2 id="add-title" className="text-lg font-display font-extrabold">Add student</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full hover:bg-paper"><X size={20} /></button>
        </div>
        <div><label htmlFor="n" className={lbl}>Full name</label><input id="n" required minLength={2} value={f.fullName} onChange={set("fullName")} className={inp} /></div>
        <div><label htmlFor="e" className={lbl}>Email</label><input id="e" type="email" required value={f.email} onChange={set("email")} className={inp} /></div>
        <div><label htmlFor="p" className={lbl}>Phone</label><input id="p" type="tel" required placeholder="0771234567" value={f.phone} onChange={set("phone")} className={inp} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="s" className={lbl}>School (optional)</label><input id="s" value={f.school} onChange={set("school")} className={inp} /></div>
          <div>
            <label htmlFor="y" className={lbl}>Grade</label>
            <select id="y" required value={f.grade} onChange={set("grade")} className={inp}>
              <option value="" disabled>Select…</option>
              {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="pw" className={lbl}>Temporary password</label>
          <input id="pw" type="text" required minLength={8} autoComplete="off" value={f.password} onChange={set("password")} className={inp} />
          <p className="mt-1 text-xs text-muted">At least 8 characters. Give it to the student; they should change it after logging in.</p>
        </div>
        {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p>}
        <div className="flex gap-3">
          <button disabled={busy} className="h-12 flex-1 rounded-full bg-brand font-semibold text-white hover:bg-brand-hover disabled:opacity-60">{busy ? "Adding…" : "Add student"}</button>
          <button type="button" onClick={onClose} disabled={busy} className="h-12 rounded-full border border-line px-5 font-semibold">Cancel</button>
        </div>
      </form>
    </div>
  );
}
