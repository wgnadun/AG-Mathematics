import { CalendarDays } from "lucide-react";
import type { Slot } from "../catalogue";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function WeeklySchedule({ slots }: { slots: Slot[] }) {
  return (
    <section className="mt-8">
      <h2 className="flex flex-wrap items-center gap-2 font-bold">
        <CalendarDays className="text-brand" size={18} aria-hidden />Weekly schedule
        <span className="text-xs font-normal tracking-normal text-muted">(Sri Lanka time)</span>
      </h2>
      {slots.length === 0
        ? <p className="mt-2 text-sm text-muted">No times have been published for this class yet.</p>
        : <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-white">
            {slots.map((s, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
                <span className="font-semibold">{DAYS[s.weekday]}</span>
                <span className="tabular-nums">{s.startTime} – {s.endTime}</span>
              </li>
            ))}
          </ul>}
    </section>
  );
}
