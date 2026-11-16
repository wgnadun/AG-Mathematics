import { Link } from "react-router-dom";
import { BookOpen, CalendarDays, LogIn, ShieldCheck, Video, Wallet } from "lucide-react";
import { Container, EmptyState } from "../../../components/shared/Section";
import { useAuth } from "../../auth/auth";
import { useAccount } from "../../auth/components/UserMenu";

const benefits = [
  { icon: BookOpen, title: "Structured monthly classes", text: "Enroll in a batch each month after your payment is verified." },
  { icon: Video, title: "Live & recorded lessons", text: "Join live Zoom classes and buy individual past recordings." },
  { icon: Wallet, title: "Simple bank-transfer payment", text: "Upload your slip; an admin verifies it before access is granted." },
  { icon: ShieldCheck, title: "Your data, protected", text: "Private payment slips and role-based access." },
];

export default function Home() {
  const { session } = useAuth();
  const acc = useAccount();
  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand">Mathematics · Grades 6 to 11</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-tight md:text-6xl">Learn mathematics with clarity and confidence.</h1>
          <p className="mt-5 max-w-xl text-white/70">Teacher introduction and results will appear here once real details are added.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/classes" className="inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-3 font-semibold hover:bg-brand-hover"><BookOpen size={18} />Explore Classes</Link>
            <Link to={session ? acc.home : "/login"} className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-6 py-3 font-semibold hover:bg-white/10"><LogIn size={18} />{session ? "My Dashboard" : "Student Login"}</Link>
            <Link to="/schedule" className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-6 py-3 font-semibold hover:bg-white/10"><CalendarDays size={18} />Class Schedule</Link>
          </div>
        </div>
      </section>
      <Container>
        <h2 className="text-2xl font-extrabold md:text-3xl">Why learn here</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-line bg-paper p-5">
              <Icon className="text-brand" />
              <p className="mt-3 font-bold">{title}</p>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-12"><EmptyState title="Verified results" text="Student results are published by the administrator. None are shown until added." /></div>
      </Container>
    </>
  );
}
