// Demo data for local development. EVERYTHING is clearly marked "[DEMO]" / slug "demo-*".
//   seed:    node database/seeds/dummy.mjs         (idempotent — safe to run twice)
//   remove:  node database/seeds/dummy.mjs --remove
// Run with DATABASE_URL set (apps/api/.dev.vars). Never use on a production database.
import { Pool } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const pool = new Pool({ connectionString: url });

async function remove(q) {
  // Never delete a demo class that real activity (enrollments/payments) points at; leave it, report it.
  const inUse = "exists (select 1 from enrollments e where e.batch_id=b.id) or exists (select 1 from payment_submissions p where p.batch_id=b.id)";
  const kept = await q(`select b.name from batches b join courses c on c.id=b.course_id where c.slug like 'demo-%' and (${inUse})`);
  await q("delete from class_schedules where batch_id in (select b.id from batches b join courses c on c.id=b.course_id where c.slug like 'demo-%' and not (" + inUse + "))");
  await q("delete from live_sessions where title like '[DEMO]%'");
  await q("delete from recordings where title like '[DEMO]%'");
  await q("delete from batches b where b.course_id in (select id from courses where slug like 'demo-%') and not (" + inUse + ")");
  await q("delete from courses c where c.slug like 'demo-%' and not exists (select 1 from batches b where b.course_id=c.id)");
  if (kept.rows.length) console.log("Kept (in use by enrollments/payments):", kept.rows.map((r) => r.name).join(", "));
  await q("delete from announcements where title like '[DEMO]%'");
  await q("delete from academic_results where student_name like '[DEMO]%'");
  await q("delete from testimonials where author_name like '[DEMO]%'");
}

async function seed(q) {
  const courses = [
    ["demo-combined-maths", "[DEMO] Mathematics (Grades 6–11)", "Demo course. Replace with your real course description."],
    ["demo-revision", "[DEMO] Intensive Revision", "Demo revision course for exam preparation."],
  ];
  const courseId = {};
  for (const [slug, title, description] of courses) {
    const r = await q(
      "insert into courses (slug,title,description,published) values ($1,$2,$3,true) on conflict (slug) do update set title=excluded.title returning id",
      [slug, title, description],
    );
    courseId[slug] = r.rows[0].id;
  }

  // [course, name, grade, mode, location, feeMinor (LKR x100)]
  const batches = [
    ["demo-combined-maths", "[DEMO] Grade 6 – Colombo", "Grade 6", "physical", "Colombo (demo venue)", 200000],
    ["demo-combined-maths", "[DEMO] Grade 8 – Online", "Grade 8", "online", null, 180000],
    ["demo-combined-maths", "[DEMO] Grade 10 – Online", "Grade 10", "online", null, 250000],
    ["demo-revision", "[DEMO] Grade 11 – Kandy", "Grade 11", "physical", "Kandy (demo venue)", 300000],
  ];
  const batchIds = [];
  for (const [slug, name, grade, mode, location, fee] of batches) {
    const ex = await q("select id from batches where course_id=$1 and name=$2", [courseId[slug], name]);
    if (ex.rows[0]) { batchIds.push(ex.rows[0].id); continue; }
    const r = await q(
      "insert into batches (course_id,name,grade,mode,location,monthly_fee_minor,published) values ($1,$2,$3,$4,$5,$6,true) returning id",
      [courseId[slug], name, grade, mode, location, fee],
    );
    batchIds.push(r.rows[0].id);
    // weekday: 0=Sun … 6=Sat
    const slots = [[2, "18:00", "20:00"], [5, "16:00", "18:00"]];
    for (const [d, s, e] of slots) {
      await q("insert into class_schedules (batch_id,weekday,start_time,end_time) values ($1,$2,$3,$4)", [r.rows[0].id, d, s, e]);
    }
  }

  const recs = [
    ["[DEMO] Limits – Lesson 1", "Limits", "2026-10-05"],
    ["[DEMO] Differentiation – Lesson 2", "Differentiation", "2026-10-12"],
    ["[DEMO] Integration – Lesson 3", "Integration", "2026-10-19"],
  ];
  for (const [title, topic, on] of recs) {
    const ex = await q("select 1 from recordings where title=$1", [title]);
    if (ex.rows[0]) continue;
    // 'dQw4w9WgXcQ' is a placeholder video id — replace with a real unlisted YouTube id in the admin UI.
    await q(
      "insert into recordings (batch_id,title,topic,recorded_on,provider_video_id,price_minor,published) values ($1,$2,$3,$4,'dQw4w9WgXcQ',10000,true)",
      [batchIds[1], title, topic, on],
    );
  }

  const ann = [["[DEMO] Welcome to the new term", "Demo announcement. Classes begin next week."], ["[DEMO] Holiday notice", "Demo announcement about a class holiday."]];
  for (const [t, b] of ann) {
    if (!(await q("select 1 from announcements where title=$1", [t])).rows[0])
      await q("insert into announcements (title,body,published) values ($1,$2,true)", [t, b]);
  }
  const res = [["[DEMO] Sample Student A", 2025, "3 A passes (demo)", "Demo rank"], ["[DEMO] Sample Student B", 2025, "2 A, 1 B (demo)", null]];
  for (const [n, y, r, k] of res) {
    if (!(await q("select 1 from academic_results where student_name=$1", [n])).rows[0])
      await q("insert into academic_results (student_name,exam_year,result,rank,published) values ($1,$2,$3,$4,true)", [n, y, r, k]);
  }
  const tes = [["[DEMO] Sample Parent", "Demo testimonial text."], ["[DEMO] Sample Student", "Another demo testimonial."]];
  for (const [a, b] of tes) {
    if (!(await q("select 1 from testimonials where author_name=$1", [a])).rows[0])
      await q("insert into testimonials (author_name,body,published) values ($1,$2,true)", [a, b]);
  }
}

const q = (text, params) => pool.query(text, params);
try {
  if (process.argv.includes("--remove")) { await remove(q); console.log("Demo data removed."); }
  else {
    await seed(q);
    for (const t of ["courses", "batches", "class_schedules", "recordings", "announcements", "academic_results", "testimonials"]) {
      console.log(t.padEnd(18), (await q(`select count(*)::int n from ${t}`)).rows[0].n);
    }
  }
} finally { await pool.end(); }
