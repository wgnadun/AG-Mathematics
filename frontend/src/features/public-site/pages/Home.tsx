import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BookOpen, CirclePlay, GraduationCap, MonitorPlay, School, ShieldCheck, Video, Wallet } from "lucide-react";
import { BRAND } from "../../../app/config/config";
import Surface from "../Surface";

const benefits = [
  { icon: BookOpen, title: "Choose a class", text: "Find your grade, compare monthly fees and check the weekly timetable for each class." },
  { icon: Wallet, title: "Submit your payment", text: "Pay by bank transfer and upload your slip from your student account." },
  { icon: Video, title: "Start learning", text: "Once your payment is approved, join your class in person or open Zoom from your dashboard." },
];

const facts = [
  { icon: GraduationCap, label: "Grade levels", value: "Grades 6 – 11" },
  { icon: School, label: "Class formats", value: "In-person & online" },
  { icon: MonitorPlay, label: "Lesson access", value: "Live & recorded" },
  { icon: ShieldCheck, label: "Payment method", value: "Bank transfer" },
];

export default function Home() {
  return (
    <>
      <section className="hero graph-paper">
        <div className="wrap hero-grid">
          <div className="intro">
            <p className="eyebrow kicker">{BRAND.tagline}</p>
            <h1 className="display">
              Akila<br />Gunawardhana<span className="text-brand">.</span>
            </h1>
            <p className="hero-copy">Build confidence in mathematics with in-person classes, live online sessions and recorded lessons.</p>
            <div className="hero-actions flex flex-wrap gap-3">
              <Link to="/classes" className="pill pill-solid">Explore Classes <ArrowUpRight size={19} /></Link>
              <Link to="/classes?tab=past" className="pill pill-outline"><CirclePlay size={19} />Past Lessons</Link>
            </div>
          </div>
          <Surface />
        </div>
      </section>
      <dl className="wrap facts">
        {facts.map(({icon: Icon, label, value}) => (
          <div key={label}>
            <dt><Icon size={26} strokeWidth={1.75} aria-hidden />{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <section className="border-t border-line">
        <div className="wrap py-15 sm:py-21">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="display text-4xl sm:text-5xl">How it works<span className="text-brand">.</span></h2>
            <Link to="/classes" className="text-link">Browse classes <ArrowRight size={17} /></Link>
          </div>
          <ol className="mt-9 grid gap-5 md:grid-cols-3">
            {benefits.map(({icon: Icon, title, text}, i) => (
              <li className="panel step p-6 lg:p-8" key={title}>
                <div className="mb-8 flex items-center justify-between">
                  <Icon className="text-brand" size={28} strokeWidth={1.7} />
                  <span className="eyebrow" aria-hidden>0{i + 1}</span>
                </div>
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 text-sm">
            <p className="flex items-center gap-2 text-muted"><ShieldCheck size={19} className="shrink-0" />Payment slips are private and reviewed by an administrator.</p>
            <Link className="text-link" to="/results">Student results <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
