// Public examples from backend/seeds/dummy.mjs for the static GitHub Pages build.
const maths = "[DEMO] Mathematics (Grades 6–11)";
const schedules = [
  { weekday: 2, startTime: "18:00", endTime: "20:00" },
  { weekday: 5, startTime: "16:00", endTime: "18:00" },
];

function batch(grade: number, city: string | null, monthlyFeeMinor: number, courseTitle = maths) {
  return {
    id: `grade-${grade}`, name: `[DEMO] Grade ${grade} – ${city ?? "Online"}`,
    grade: `Grade ${grade}`, mode: city ? "physical" as const : "online" as const,
    location: city && `${city} (demo venue)`, monthlyFeeMinor, courseTitle,
    courseDescription: "", imageUrl: null, capacity: null, schedules,
  };
}

export const demoClasses = [
  batch(6, "Colombo", 200000),
  batch(8, null, 180000),
  batch(10, null, 250000),
  batch(11, "Kandy", 300000, "[DEMO] Intensive Revision"),
];

export const demoRecordings = ["Limits", "Differentiation", "Integration"].map((topic, i) => ({
  id: `lesson-${i + 1}`, title: `[DEMO] ${topic} – Lesson ${i + 1}`, topic,
  recordedOn: ["2026-10-05", "2026-10-12", "2026-10-19"][i],
  priceMinor: 10000, grade: "Grade 8", courseTitle: maths,
}));
