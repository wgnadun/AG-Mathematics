import { Link } from "react-router-dom";
import { BookOpen, CalendarDays, LogIn } from "lucide-react";

export default function Home() {
  return (
    <div>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <span className="font-extrabold tracking-tight">AKILA GUNAWARDHANA <span className="text-brand">MATHEMATICS</span></span>
          <Link to="/" className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:bg-paper"><LogIn size={16} />Student Login</Link>
        </div>
      </header>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand">A/L Combined Mathematics</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-tight md:text-6xl">Learn mathematics with clarity and confidence.</h1>
          <p className="mt-5 max-w-xl text-white/70">Placeholder copy — teacher details, results and class information will be added from the admin dashboard.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button className="inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-3 font-semibold hover:bg-brand-hover"><BookOpen size={18} />Explore Classes</button>
            <button className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-6 py-3 font-semibold hover:bg-white/10"><CalendarDays size={18} />Class Schedule</button>
          </div>
        </div>
      </section>
    </div>
  );
}
