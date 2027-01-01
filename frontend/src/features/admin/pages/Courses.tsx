import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { api, ApiError } from "../../../lib/api/client";
import ClassCover from "../../../components/shared/ClassCover";
import { EmptyState } from "../../../components/shared/Section";

type Course = { id: string; slug: string; title: string; description: string; published: boolean; imageUrl: string | null };

const errs: Record<string, string> = {
  too_large: "Image is too large (max 2 MB).",
  bad_type: "Use a JPG, PNG or WebP image.",
  empty: "The file is empty.",
  storage_unavailable: "Image storage is not available.",
  slug_taken: "That slug is already used.",
  invalid_input: "Please check the details. The slug may only use lowercase letters, numbers and dashes.",
};

export default function AdminCourses() {
  const [items, setItems] = useState<Course[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", slug: "", description: "" });
  const fileRef = useRef<HTMLInputElement>(null);
  const target = useRef<string>("");

  const load = useCallback(() => {
    api<{ data: Course[] }>("/admin/courses").then((r) => setItems(r.data)).catch(() => { setItems([]); setMsg({ ok: false, text: "Could not load courses." }); });
  }, []);
  useEffect(load, [load]);

  const fail = (e: unknown) => setMsg({ ok: false, text: errs[(e as ApiError).code] ?? "Something went wrong." });

  const pick = (id: string) => { target.current = id; fileRef.current?.click(); };
  const upload = async (file: File | undefined) => {
    if (!file) return;
    const id = target.current;
    setBusyId(id); setMsg(null);
    const fd = new FormData(); fd.set("image", file);
    try { await api(`/admin/courses/${id}/image`, { method: "PUT", body: fd }); setMsg({ ok: true, text: "Image updated." }); load(); }
    catch (e) { fail(e); } finally { setBusyId(null); if (fileRef.current) fileRef.current.value = ""; }
  };
  const removeImage = async (id: string) => {
    if (!confirm("Remove this image?")) return;
    setBusyId(id);
    try { await api(`/admin/courses/${id}/image`, { method: "DELETE" }); load(); } catch (e) { fail(e); } finally { setBusyId(null); }
  };
  const togglePublish = async (c: Course) => {
    try { await api(`/admin/courses/${c.id}`, { method: "PATCH", body: JSON.stringify({ published: !c.published }) }); load(); } catch (e) { fail(e); }
  };
  const create = async (e: FormEvent) => {
    e.preventDefault(); setMsg(null);
    try { await api("/admin/courses", { method: "POST", body: JSON.stringify({ ...form, published: false }) }); setForm({ title: "", slug: "", description: "" }); setMsg({ ok: true, text: "Course created (unpublished). Add an image, then publish." }); load(); }
    catch (x) { fail(x); }
  };

  const inp = "mt-1 h-11 w-full rounded-lg border border-line px-3";
  return (
    <div className="max-w-5xl">
      <h1 className="page-title">Courses</h1>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0])} aria-label="Choose cover image" />
      {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-4 rounded-lg p-3 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{msg.text}</p>}

      <form onSubmit={create} className="mt-6 grid gap-3 rounded-2xl border border-line bg-white p-5 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">New course</h2>
        <div><label htmlFor="t" className="text-sm font-semibold">Title</label><input id="t" required minLength={2} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inp} /></div>
        <div><label htmlFor="sl" className="text-sm font-semibold">Slug</label><input id="sl" required pattern="[a-z0-9\-]{2,60}" placeholder="combined-maths" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inp} /></div>
        <div className="sm:col-span-2"><label htmlFor="d" className="text-sm font-semibold">Description</label><input id="d" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inp} /></div>
        <button className="h-11 rounded-full bg-brand px-5 font-semibold text-white hover:bg-brand-hover sm:w-40">Create course</button>
      </form>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items?.length === 0 && <div className="sm:col-span-2 lg:col-span-3"><EmptyState title="No courses yet" text="Create your first course above." /></div>}
        {items?.map((c) => (
          <article key={c.id} className="overflow-hidden rounded-2xl border border-line bg-white">
            <ClassCover src={c.imageUrl} alt={c.title} />
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-bold">{c.title}</h2>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c.published ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>{c.published ? "Published" : "Draft"}</span>
              </div>
              <p className="text-xs text-muted">/{c.slug}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button disabled={busyId === c.id} onClick={() => pick(c.id)} className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-3 text-sm font-semibold"><ImagePlus size={16} />{busyId === c.id ? "Uploading…" : c.imageUrl ? "Replace image" : "Add image"}</button>
                {c.imageUrl && <button disabled={busyId === c.id} onClick={() => removeImage(c.id)} aria-label="Remove image" className="grid h-10 w-10 place-items-center rounded-full border border-line text-brand"><Trash2 size={16} /></button>}
                <button onClick={() => togglePublish(c)} className="h-10 rounded-full bg-ink px-3 text-sm font-semibold text-white">{c.published ? "Unpublish" : "Publish"}</button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted">Images: JPG, PNG or WebP, max 2 MB. A 16:9 image (e.g. 1280×720) fits the card best.</p>
    </div>
  );
}
