import { Link } from "react-router-dom";
import { ArrowUpRight, BookOpen, ShieldCheck, Sigma, Video, Wallet } from "lucide-react";
import { Container, EmptyState } from "../../../components/shared/Section";
import { BRAND } from "../../../app/config/config";
import { useAuth } from "../../auth/auth";
import { useAccount } from "../../auth/components/UserMenu";

const benefits = [
  { icon: BookOpen, label: "Classes", title: "Structured monthly classes", text: "Enroll in a batch each month after your payment is verified." },
  { icon: Video, label: "Lessons", title: "Live & recorded lessons", text: "Join live Zoom classes and buy individual past lessons to watch on the site." },
  { icon: Wallet, label: "Payment", title: "Simple bank-transfer payment", text: "Upload your slip; an admin verifies it before access is granted." },
  { icon: ShieldCheck, label: "Privacy", title: "Your data, protected", text: "Private payment slips and role-based access." },
];

const facts = [
  ["Grades", "6 – 11"],
  ["Modes", "Physical · Online"],
  ["Lessons", "Live + recorded"],
  ["Payment", "Bank transfer"],
];

export default function Home() {
  const { session } = useAuth();
  const acc = useAccount();
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-12 pt-10 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
        <div className="flex flex-col justify-center">
          <p className="eyebrow">{BRAND.tagline}</p>
          <h1 className="display mt-6 text-[clamp(2.75rem,6.2vw,5.5rem)]">
            Akila<br />Gunawardhana
          </h1>
          <p className="eyebrow mt-4">Mathematics teacher</p>

          <div className="mt-10 border-l-2 border-brand pl-5">
            <p className="text-xl font-bold md:text-2xl">Learn mathematics with clarity and confidence.</p>
            <p className="mt-2 max-w-md text-muted">Teacher introduction and results will appear here once real details are added.</p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/classes" className="pill pill-solid">Join Classes <ArrowUpRight size={16} aria-hidden /></Link>
            <Link to="/classes?tab=past" className="pill pill-outline">Past Lessons</Link>
            <Link to={session ? acc.home : "/login"} className="linkline">{session ? "My Dashboard" : "Student Login"} ↗</Link>
          </div>
        </div>

        {/* Teacher photo goes here once supplied; until then, a brand panel. */}
        <div className="relative grid min-h-[22rem] place-items-center overflow-hidden rounded-3xl bg-ink lg:min-h-[32rem]" aria-hidden>
          <Sigma className="absolute -right-10 -top-8 h-80 w-80 text-white/5" />
          <p className="absolute left-6 top-6 font-mono text-xs text-white/25">∫ f(x) dx</p>
          <p className="absolute bottom-6 right-6 font-mono text-xs text-white/25">a² + b² = c²</p>
          <p className="absolute bottom-6 left-6 font-mono text-xs text-white/25">lim x→0</p>
          <div className="grid h-48 w-48 place-items-center rounded-full bg-white shadow-2xl md:h-60 md:w-60">
            <img src={`${import.meta.env.BASE_URL}icons/favicon.png`} alt="" className="h-36 w-36 md:h-44 md:w-44" />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-6 border-t border-line pt-6 lg:col-span-2 lg:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="eyebrow">{k}</dt>
              <dd className="mt-2 font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="display text-4xl md:text-6xl">Why learn here.</h2>
            <p className="mt-3 text-muted">Everything you need to join, pay and learn, in one place.</p>
          </div>
          <Link to="/classes" className="linkline">Browse classes →</Link>
        </div>

        <ul className="mt-10 grid gap-x-12 border-t border-line md:grid-cols-2">
          {benefits.map(({ icon: Icon, label, title, text }, i) => (
            <li key={title} className="flex gap-5 border-b border-line py-7">
              <Icon className="mt-1 shrink-0 text-ink" size={28} strokeWidth={1.5} aria-hidden />
              <div>
                <p className="eyebrow">0{i + 1} <span className="ml-2 text-ink">{label}</span></p>
                <p className="mt-2 text-lg font-bold">{title}</p>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-14">
          <h2 className="display text-4xl md:text-6xl">Our results.</h2>
          <div className="mt-6"><EmptyState title="Verified results" text="Student results are published by the administrator. None are shown until added." /></div>
        </div>
      </Container>
    </>
  );
}
