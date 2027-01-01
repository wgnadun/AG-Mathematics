import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, ApiError } from "../../../lib/api/client";
import { formatLkr } from "../../../app/config/config";
import { EmptyState } from "../../../components/shared/Section";

type Recording = {
  id: string; title: string; topic: string | null; recordedOn: string | null; batchId: string | null;
  priceMinor: number; published: boolean; youtubeUrl: string; batchName: string | null; grade: string | null;
};
type Batch = { id: string; courseTitle: string; name: string; grade: string };

const errs: Record<string, string> = {
  invalid_input: "Please check the details. The link must be a YouTube video link (unlisted is fine).",
  batch_not_found: "That class no longer exists.",
  has_records: "Students have paid for this lesson, so it can't be deleted. Unpublish it instead.",
};
const empty = { title: "", topic: "", recordedOn: "", batchId: "", priceLkr: "100", youtubeUrl: "", published: true };

export default function AdminRecordings() {
  const [items, setItems] = useState<Recording[] | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);

  const load = useCallback(() => {
    api<{ data: Recording[] }>("/admin/recordings").then((r) => setItems(r.data)).catch(() => { setItems([]); setMsg({ ok: false, text: "Could not load lessons." }); });
  }, []);
  useEffect(load, [load]);
  useEffect(() => { api<{ data: Batch[] }>("/admin/batches").then((r) => setBatches(r.data)).catch(() => undefined); }, []);

  const fail = (e: unknown) => setMsg({ ok: false, text: errs[(e as ApiError).code] ?? "Something went wrong." });

  const save = async (e: FormEvent) => {
    e.preventDefault(); setMsg(null);
    const body = JSON.stringify({
      title: form.title, topic: form.topic || undefined, recordedOn: form.recordedOn || undefined,
      batchId: form.batchId || undefined, priceMinor: Math.round(Number(form.priceLkr) * 100),
      youtubeUrl: form.youtubeUrl, published: form.published,
    });
    try {
      await api(editing ? `/admin/recordings/${editing}` : "/admin/recordings", { method: editing ? "PUT" : "POST", body });
      setMsg({ ok: true, text: editing ? "Lesson updated." : "Lesson added." });
      setForm(empty); setEditing(null); load();
    } catch (x) { fail(x); }
  };

  const edit = (r: Recording) => {
    setEditing(r.id); setMsg(null);
    setForm({ title: r.title, topic: r.topic ?? "", recordedOn: r.recordedOn ?? "", batchId: r.batchId ?? "", priceLkr: String(r.priceMinor / 100), youtubeUrl: r.youtubeUrl, published: r.published });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const toggle = async (r: Recording) => {
    try { await api(`/admin/recordings/${r.id}`, { method: "PATCH", body: JSON.stringify({ published: !r.published }) }); load(); } catch (x) { fail(x); }
  };
  const remove = async (r: Recording) => {
    if (!confirm(`Delete "${r.title}"?`)) return;
    try { await api(`/admin/recordings/${r.id}`, { method: "DELETE" }); load(); } catch (x) { fail(x); }
  };

  const inp = "mt-1 h-11 w-full rounded-lg border border-line px-3";
  return (
    <div className="max-w-5xl">
      <h1 className="page-title">Past lessons</h1>
      <p className="mt-1 text-sm text-muted">Paste an <strong>unlisted</strong> YouTube link. Students see the video only after their payment is approved; the link is never shown publicly.</p>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-4 rounded-lg p-3 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{msg.text}</p>}

      <form onSubmit={save} className="mt-6 grid gap-3 rounded-2xl border border-line bg-white p-5 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">{editing ? "Edit lesson" : "Add lesson"}</h2>
        <div className="sm:col-span-2"><label htmlFor="ytu" className="text-sm font-semibold">YouTube link (unlisted)</label>
          <input id="ytu" required type="url" placeholder="https://youtu.be/…" value={form.youtubeUrl} onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })} className={inp} /></div>
        <div><label htmlFor="rt" className="text-sm font-semibold">Title</label>
          <input id="rt" required minLength={2} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inp} /></div>
        <div><label htmlFor="rtp" className="text-sm font-semibold">Topic (optional)</label>
          <input id="rtp" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className={inp} /></div>
        <div><label htmlFor="rd" className="text-sm font-semibold">Lesson date (optional)</label>
          <input id="rd" type="date" value={form.recordedOn} onChange={(e) => setForm({ ...form, recordedOn: e.target.value })} className={inp} /></div>
        <div><label htmlFor="rp" className="text-sm font-semibold">Price (LKR)</label>
          <input id="rp" required type="number" min="1" step="1" value={form.priceLkr} onChange={(e) => setForm({ ...form, priceLkr: e.target.value })} className={inp} /></div>
        <div><label htmlFor="rb" className="text-sm font-semibold">Class (optional)</label>
          <select id="rb" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })} className={inp}>
            <option value="">— None —</option>
            {batches.map((b) => <option key={b.id} value={b.id}>{b.grade} · {b.courseTitle} — {b.name}</option>)}
          </select></div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
          <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />Published
        </label>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button className="h-11 rounded-full bg-brand px-5 font-semibold text-white hover:bg-brand-hover">{editing ? "Save changes" : "Add lesson"}</button>
          {editing && <button type="button" onClick={() => { setEditing(null); setForm(empty); }} className="h-11 rounded-full border border-line px-5 font-semibold">Cancel</button>}
        </div>
      </form>

      <div className="mt-6 space-y-3">
        {items?.length === 0 && <EmptyState title="No past lessons yet" text="Add your first lesson above." />}
        {items?.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
            <div className="min-w-0">
              <p className="font-semibold">{r.title} <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-semibold ${r.published ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>{r.published ? "Published" : "Draft"}</span></p>
              <p className="text-sm text-muted">{[r.grade, r.batchName, r.topic, r.recordedOn].filter(Boolean).join(" · ") || "No class"} · {formatLkr(r.priceMinor)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => edit(r)} className="h-10 rounded-full border border-line px-3 text-sm font-semibold">Edit</button>
              <button onClick={() => toggle(r)} className="h-10 rounded-full border border-line px-3 text-sm font-semibold">{r.published ? "Unpublish" : "Publish"}</button>
              <button onClick={() => remove(r)} className="h-10 rounded-full bg-brand px-3 text-sm font-semibold text-white">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
