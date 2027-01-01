import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Container, EmptyState, Loading, PageHeader } from "../../../components/shared/Section";
import { useClasses, useClassDetail } from "../../courses/catalogue";
import WeeklySchedule from "../../courses/components/WeeklySchedule";

export function About() {
  return (
    <>
      <PageHeader title="Akila Gunawardhana" subtitle="Mathematics teacher for Grades 6 to 11" />
      <Container>
        <div className="panel max-w-3xl space-y-5 p-6 sm:p-9">
          <h2 className="text-2xl font-bold">Learning with Akila</h2>
          <p className="leading-relaxed text-muted">Choose a monthly class for your grade. You can study in person or attend live lessons on Zoom. Each class page lists the fee, location or online format, and available times.</p>
          <p className="leading-relaxed text-muted">If you need to revisit a topic, you can buy individual recorded lessons and watch them from your student account.</p>
          <Link to="/classes" className="pill pill-solid">Explore Classes <ArrowUpRight size={18} /></Link>
        </div>
      </Container>
    </>
  );
}

export function Schedule() {
  const { items, error } = useClasses();
  const [selected, setSelected] = useState("");
  const id = selected || items?.[0]?.id;
  const detail = useClassDetail(id);
  return (
    <>
      <PageHeader title="Class schedule" subtitle="Select a class to see its weekly timetable." />
      <Container>
        {!items ? <Loading /> : error ?
          <EmptyState title="Could not load classes" text="Please try again shortly." /> :
          !items.length ? <EmptyState title="No schedule published" text="Times will appear here when classes are available." /> :
          <div className="panel max-w-3xl p-5 sm:p-8">
            <label className="block text-sm font-semibold" htmlFor="batch">Class</label>
            <select className="field mt-2" id="batch" value={id} onChange={e => setSelected(e.target.value)}>
              {items.map(c => <option key={c.id} value={c.id}>{c.name} · {c.grade} · {c.courseTitle}</option>)}
            </select>
            {detail === undefined ? <Loading /> : detail === null ?
              <p role="alert" className="mt-6 text-brand">Could not load this timetable. Please try again.</p> :
              <>
                <h2 className="mt-6 text-xl font-bold">{detail.courseTitle}</h2>
                <p className="mt-1 text-sm text-muted">{detail.grade} · {detail.name}</p>
                <WeeklySchedule slots={detail.schedules} />
                <Link className="text-link mt-6 text-brand" to={"/classes/" + id}>View class details <ArrowUpRight size={18} /></Link>
              </>}
          </div>}
      </Container>
    </>
  );
}

export function Results() {
  return (
    <>
      <PageHeader title="Student results" subtitle="Verified results and achievements" />
      <Container>
        <EmptyState title="No results published yet" text="Student results will appear here after verification.">
          <Link className="pill pill-outline mt-6" to="/classes">Browse classes</Link>
        </EmptyState>
      </Container>
    </>
  );
}

const policy = (title: string) => () => (
  <>
    <PageHeader title={title} />
    <Container>
      <EmptyState title="This policy has not been published yet" text="Please contact us if you have questions.">
        <Link className="pill pill-outline mt-6" to="/contact">Contact</Link>
      </EmptyState>
    </Container>
  </>
);
export const Privacy = policy("Privacy Policy");
export const Terms = policy("Terms and Conditions");
export const Refunds = policy("Payment and Refund Policy");
