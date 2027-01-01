import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, Video, X } from "lucide-react";
import { GRADES } from "@ag/shared";
import { api, ApiError } from "../../../lib/api/client";
import { formatLkr } from "../../../app/config/config";
import { EmptyState } from "../../../components/shared/Section";

type Slot = { weekday: number; startTime: string; endTime: string };
type Batch = {
  id: string; courseId: string; courseTitle: string; name: string; grade: string; mode: "physical" | "online";
  location: string | null; monthlyFeeMinor: number; capacity: number | null;
  zoomJoinUrl: string | null; zoomPasscode: string | null; published: boolean;
  activeEnrollments: number; schedules: Slot[];
};
type Course = { id: string; title: string };

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const errs: Record<string, string> = {
  has_records: "This class has students, payments, recordings or sessions, so it can't be deleted. Unpublish it instead.",
  invalid_input: "Please check the details: choose a grade, and the Zoom link must be a https://…zoom.us link and each time slot must end after it starts.",
  course_not_found: "Select a valid course. Create one under Courses first.",
};

/** "2500" or "2500.50" -> minor units without floating-point maths. */
function toMinor(v: string): number | null {
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(v.trim());
  return m ? Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0") || 0) : null;
}
const toRupees = (minor: number) => (minor % 100 ? (minor / 100).toFixed(2) : String(minor / 100));

type Form = {
  courseId: string; name: string; grade: string; mode: "physical" | "online"; location: string;
  fee: string; capacity: string; zoomJoinUrl: string; zoomPasscode: string; published: boolean; schedules: Slot[];
};
const blank = (courseId: string): Form => ({
  courseId, name: "", grade: "", mode: "physical", location: "",
  fee: "", capacity: "", zoomJoinUrl: "", zoomPasscode: "", published: false, schedules: [],
});

export default function AdminClasses() {
  const [items, setItems] = useState<Batch[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [fMode, setFMode] = useState<"all" | "online" | "physical">("all");
  const [fGrade, setFGrade] = useState("all"); // "all" | a grade from GRADES

  const load = useCallback(() => {
    api<{ data: Batch[] }>("/admin/batches").then((r) => setItems(r.data)).catch(() => { setItems([]); setMsg({ ok: false, text: "Could not load classes." }); });
  }, []);
  useEffect(() => { load(); api<{ data: Course[] }>("/admin/courses").then((r) => setCourses(r.data)).catch(() => {}); }, [load]);

  const edit = (b: Batch) => setEditing({
    id: b.id,
    form: {
      courseId: b.courseId, name: b.name, grade: b.grade, mode: b.mode, location: b.location ?? "",
      fee: toRupees(b.monthlyFeeMinor), capacity: b.capacity ? String(b.capacity) : "",
      zoomJoinUrl: b.zoomJoinUrl ?? "", zoomPasscode: b.zoomPasscode ?? "", published: b.published, schedules: b.schedules,
    },
  });

  const remove = async (b: Batch) => {
    if (!confirm(`Delete "${b.name}"? This cannot be undone.`)) return;
    try { await api(`/admin/batches/${b.id}`, { method: "DELETE" }); setMsg({ ok: true, text: "Class deleted." }); load(); }
    catch (e) { setMsg({ ok: false, text: errs[(e as ApiError).code] ?? "Could not delete the class." }); }
  };

  const shown = (items ?? []).filter((b) =>
    (fMode === "all" || b.mode === fMode) &&
    (fGrade === "all" || b.grade === fGrade));

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Classes</h1>
        <button onClick={() => { setMsg(null); setEditing({ id: null, form: blank(courses[0]?.id ?? "") }); }} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-4 font-semibold text-white hover:bg-brand-hover"><Plus size={18} />New class</button>
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-4 rounded-lg p-3 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{msg.text}</p>}

      <div className="mt-4 flex flex-wrap items-end gap-3" role="group" aria-label="Filter classes">
        <div>
          <label htmlFor="fm" className="block text-xs font-semibold text-muted">Mode</label>
          <select id="fm" value={fMode} onChange={(e) => setFMode(e.target.value as typeof fMode)} className="mt-1 h-11 rounded-lg border border-line bg-white px-3 text-sm">
            <option value="all">Online &amp; physical</option><option value="online">Online</option><option value="physical">Physical</option>
          </select>
        </div>
        <div>
          <label htmlFor="fg" className="block text-xs font-semibold text-muted">Grade</label>
          <select id="fg" value={fGrade} onChange={(e) => setFGrade(e.target.value)} className="mt-1 h-11 rounded-lg border border-line bg-white px-3 text-sm">
            <option value="all">All grades</option>
            {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        {(fMode !== "all" || fGrade !== "all") && (
          <button onClick={() => { setFMode("all"); setFGrade("all"); }} className="h-11 rounded-lg px-3 text-sm font-semibold text-brand">Clear filters</button>
        )}
        {items && <p className="ml-auto self-center text-sm text-muted" aria-live="polite">{shown.length} of {items.length} classes</p>}
      </div>

      <div className="mt-4 space-y-3">
        {items === null && <div className="h-24 animate-pulse rounded-2xl border border-line bg-white" />}
        {items?.length === 0 && <EmptyState title="No classes yet" text="Create a course first, then add a class (batch) to it." />}
        {items && items.length > 0 && shown.length === 0 && <EmptyState title="No classes match these filters" text="Try a different mode or grade, or clear the filters." />}
        {shown.map((b) => (
          <article key={b.id} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow !text-brand">{b.grade} · {b.mode}</p>
                <h2 className="font-bold">{b.courseTitle} — {b.name}</h2>
                <p className="text-sm text-muted">
                  {formatLkr(b.monthlyFeeMinor)} / month · {b.activeEnrollments} active {b.activeEnrollments === 1 ? "student" : "students"}
                  {b.location ? ` · ${b.location}` : ""}
                </p>
                {b.schedules.length > 0 && <p className="mt-1 text-xs text-muted">{b.schedules.map((s) => `${DAYS[s.weekday].slice(0, 3)} ${s.startTime}–${s.endTime}`).join(" · ")}</p>}
                {b.mode === "online" && (
                  <p className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold ${b.zoomJoinUrl ? "text-green-700" : "text-amber-700"}`}>
                    <Video size={14} />{b.zoomJoinUrl ? "Zoom link set" : "No Zoom link yet"}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${b.published ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>{b.published ? "Published" : "Draft"}</span>
                <button onClick={() => edit(b)} aria-label={`Edit ${b.name}`} className="grid h-10 w-10 place-items-center rounded-full border border-line"><Pencil size={16} /></button>
                <button onClick={() => remove(b)} aria-label={`Delete ${b.name}`} className="grid h-10 w-10 place-items-center rounded-full border border-line text-brand hover:bg-red-50"><Trash2 size={16} /></button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {editing && (
        <ClassDialog
          id={editing.id} initial={editing.form} courses={courses}
          onClose={() => setEditing(null)}
          onSaved={(t) => { setEditing(null); setMsg({ ok: true, text: t }); load(); }}
        />
      )}
    </div>
  );
}

function ClassDialog({ id, initial, courses, onClose, onSaved }: {
  id: string | null; initial: Form; courses: Course[]; onClose: () => void; onSaved: (m: string) => void;
}) {
  const [f, setF] = useState<Form>(initial);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); };
    document.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [busy, onClose]);

  const setSlot = (i: number, patch: Partial<Slot>) => set("schedules", f.schedules.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr("");
    const monthlyFeeMinor = toMinor(f.fee);
    if (monthlyFeeMinor === null) return setErr("Enter the monthly fee as a number, e.g. 2500 or 2500.50.");
    if (!f.courseId) return setErr(errs.course_not_found);
    setBusy(true);
    const body = {
      courseId: f.courseId, name: f.name, grade: f.grade, mode: f.mode,
      location: f.mode === "physical" ? f.location || undefined : undefined,
      monthlyFeeMinor, capacity: f.capacity ? Number(f.capacity) : undefined,
      zoomJoinUrl: f.mode === "online" ? f.zoomJoinUrl || undefined : undefined,
      zoomPasscode: f.mode === "online" ? f.zoomPasscode || undefined : undefined,
      published: f.published, schedules: f.schedules,
    };
    try {
      await api(id ? `/admin/batches/${id}` : "/admin/batches", { method: id ? "PUT" : "POST", body: JSON.stringify(body) });
      onSaved(id ? "Class updated." : "Class created.");
    } catch (x) { setErr(errs[(x as ApiError).code] ?? "Could not save the class."); setBusy(false); }
  };

  const inp = "mt-1 h-11 w-full rounded-lg border border-line px-3";
  const lbl = "block text-sm font-semibold";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="class-title" className="max-h-[94vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between">
          <h2 id="class-title" className="text-lg font-display font-extrabold">{id ? "Edit class" : "New class"}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full hover:bg-paper"><X size={20} /></button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="c" className={lbl}>Course</label>
            <select id="c" required value={f.courseId} onChange={(e) => set("courseId", e.target.value)} className={inp}>
              <option value="" disabled>Select a course…</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div><label htmlFor="n" className={lbl}>Class / batch name</label><input id="n" required minLength={2} value={f.name} onChange={(e) => set("name", e.target.value)} className={inp} /></div>
          <div>
            <label htmlFor="g" className={lbl}>Grade</label>
            <select id="g" required value={f.grade} onChange={(e) => set("grade", e.target.value)} className={inp}>
              <option value="" disabled>Select a grade…</option>
              {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="m" className={lbl}>Mode</label>
            <select id="m" value={f.mode} onChange={(e) => set("mode", e.target.value as Form["mode"])} className={inp}>
              <option value="physical">Physical</option><option value="online">Online (Zoom)</option>
            </select>
          </div>
          <div><label htmlFor="f" className={lbl}>Monthly fee (LKR)</label><input id="f" required inputMode="decimal" placeholder="2500" value={f.fee} onChange={(e) => set("fee", e.target.value)} className={inp} /></div>
          {f.mode === "physical" && <div><label htmlFor="l" className={lbl}>Location</label><input id="l" value={f.location} onChange={(e) => set("location", e.target.value)} className={inp} /></div>}
          <div><label htmlFor="cap" className={lbl}>Capacity (optional)</label><input id="cap" type="number" min={1} value={f.capacity} onChange={(e) => set("capacity", e.target.value)} className={inp} /></div>
        </div>

        {f.mode === "online" && (
          <fieldset className="rounded-lg bg-paper p-4">
            <legend className="flex items-center gap-2 px-1 text-sm font-bold"><Video size={16} />Zoom details</legend>
            <label htmlFor="z" className={lbl}>Zoom meeting link</label>
            <input id="z" type="url" placeholder="https://zoom.us/j/123456789?pwd=…" value={f.zoomJoinUrl} onChange={(e) => set("zoomJoinUrl", e.target.value)} className={inp} />
            <label htmlFor="zp" className="mt-3 block text-sm font-semibold">Passcode (optional)</label>
            <input id="zp" value={f.zoomPasscode} onChange={(e) => set("zoomPasscode", e.target.value)} className={inp} autoComplete="off" />
            <p className="mt-2 text-xs text-muted">Only students with an approved, current enrollment in this class can get this link. Turn on Zoom's waiting room and passcode as well.</p>
          </fieldset>
        )}

        <fieldset>
          <legend className="text-sm font-bold">Weekly schedule (Sri Lanka time)</legend>
          <div className="mt-2 space-y-2">
            {f.schedules.map((s, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <select aria-label="Day" value={s.weekday} onChange={(e) => setSlot(i, { weekday: Number(e.target.value) })} className="h-11 rounded-lg border border-line px-2">
                  {DAYS.map((d, n) => <option key={d} value={n}>{d}</option>)}
                </select>
                <input aria-label="Start time" type="time" required value={s.startTime} onChange={(e) => setSlot(i, { startTime: e.target.value })} className="h-11 rounded-lg border border-line px-2" />
                <span aria-hidden>–</span>
                <input aria-label="End time" type="time" required value={s.endTime} onChange={(e) => setSlot(i, { endTime: e.target.value })} className="h-11 rounded-lg border border-line px-2" />
                <button type="button" aria-label="Remove time slot" onClick={() => set("schedules", f.schedules.filter((_, j) => j !== i))} className="grid h-11 w-11 place-items-center rounded-full border border-line text-brand"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => set("schedules", [...f.schedules, { weekday: 1, startTime: "18:00", endTime: "20:00" }])} className="mt-2 inline-flex h-10 items-center gap-2 rounded-full border border-line px-3 text-sm font-semibold"><Plus size={14} />Add time slot</button>
        </fieldset>

        <label className="flex items-center gap-3 text-sm font-semibold">
          <input type="checkbox" checked={f.published} onChange={(e) => set("published", e.target.checked)} className="h-5 w-5 accent-brand" />
          Published (visible to students and visitors)
        </label>

        {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p>}
        <div className="flex gap-3">
          <button disabled={busy} className="h-12 flex-1 rounded-full bg-brand font-semibold text-white hover:bg-brand-hover disabled:opacity-60">{busy ? "Saving…" : id ? "Save changes" : "Create class"}</button>
          <button type="button" onClick={onClose} disabled={busy} className="h-12 rounded-full border border-line px-5 font-semibold">Cancel</button>
        </div>
      </form>
    </div>
  );
}
