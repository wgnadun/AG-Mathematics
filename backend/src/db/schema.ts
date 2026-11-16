import { sql } from "drizzle-orm";
import {
  boolean, check, date, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["student", "admin"]);
export const paymentTypeEnum = pgEnum("payment_type", ["monthly", "recording"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "approved", "rejected", "cancelled"]);
export const classModeEnum = pgEnum("class_mode", ["physical", "online"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** id = Supabase Auth `sub`. Role lives here, never in the token. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  role: roleEnum("role").notNull().default("student"),
  /** Set when an admin removes the user. Row is kept (payment/audit history); access is blocked. */
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const studentProfiles = pgTable("student_profiles", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull(),
  school: text("school"),
  /** "Grade 6" … "Grade 11". Nullable only for profiles created before grades existed. */
  grade: text("grade"),
  consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

export const courses = pgTable("courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  /** R2 key in the public MEDIA bucket (class cover image). */
  imageKey: text("image_key"),
  published: boolean("published").notNull().default(false),
  createdAt: createdAt(),
});

export const batches = pgTable("batches", {
  id: uuid("id").primaryKey().defaultRandom(),
  courseId: uuid("course_id").notNull().references(() => courses.id),
  name: text("name").notNull(),
  /** "Grade 6" … "Grade 11" (validated by the API against GRADES). */
  grade: text("grade").notNull(),
  mode: classModeEnum("mode").notNull(),
  location: text("location"),
  monthlyFeeMinor: integer("monthly_fee_minor").notNull(),
  capacity: integer("capacity"),
  /** Online classes: class-level Zoom details. Server-side only; released to enrolled students by the join endpoint. */
  zoomJoinUrl: text("zoom_join_url"),
  zoomPasscode: text("zoom_passcode"),
  published: boolean("published").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [
  index("batches_course_idx").on(t.courseId),
  check("batches_fee_ck", sql`${t.monthlyFeeMinor} >= 0`),
]);

export const classSchedules = pgTable("class_schedules", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id").notNull().references(() => batches.id, { onDelete: "cascade" }),
  weekday: integer("weekday").notNull(), // 0=Sunday … 6=Saturday (Asia/Colombo)
  startTime: text("start_time").notNull(), // HH:MM
  endTime: text("end_time").notNull(),
  status: text("status").notNull().default("scheduled"),
}, (t) => [
  index("schedules_batch_idx").on(t.batchId),
  check("schedules_weekday_ck", sql`${t.weekday} between 0 and 6`),
]);

/** Zoom details stay server-side; only returned by the protected join endpoint. */
export const liveSessions = pgTable("live_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id").notNull().references(() => batches.id),
  title: text("title").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  zoomMeetingId: text("zoom_meeting_id"),
  zoomJoinUrl: text("zoom_join_url"),
  zoomPasscode: text("zoom_passcode"),
  visible: boolean("visible").notNull().default(false),
  cancelled: boolean("cancelled").notNull().default(false),
}, (t) => [index("sessions_batch_start_idx").on(t.batchId, t.startsAt)]);

export const recordings = pgTable("recordings", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id").references(() => batches.id),
  title: text("title").notNull(),
  topic: text("topic"),
  recordedOn: date("recorded_on"),
  provider: text("provider").notNull().default("youtube"),
  providerVideoId: text("provider_video_id").notNull(),
  thumbnailKey: text("thumbnail_key"),
  priceMinor: integer("price_minor").notNull().default(10000), // LKR 100.00
  published: boolean("published").notNull().default(false),
});

export const paymentSubmissions = pgTable("payment_submissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => users.id),
  type: paymentTypeEnum("type").notNull(),
  batchId: uuid("batch_id").references(() => batches.id),
  recordingId: uuid("recording_id").references(() => recordings.id),
  billingMonth: text("billing_month"), // YYYY-MM, monthly only
  amountMinor: integer("amount_minor").notNull(),
  slipKey: text("slip_key").notNull(), // private R2 object key
  slipMime: text("slip_mime").notNull(),
  status: paymentStatusEnum("status").notNull().default("pending"),
  createdAt: createdAt(),
}, (t) => [
  index("payments_status_idx").on(t.status, t.createdAt),
  index("payments_student_idx").on(t.studentId),
  uniqueIndex("payments_one_pending_monthly")
    .on(t.studentId, t.batchId, t.billingMonth)
    .where(sql`${t.status} = 'pending' and ${t.type} = 'monthly'`),
  uniqueIndex("payments_one_pending_recording")
    .on(t.studentId, t.recordingId)
    .where(sql`${t.status} = 'pending' and ${t.type} = 'recording'`),
  check(
    "payments_target_ck",
    sql`(${t.type} = 'monthly' and ${t.batchId} is not null and ${t.billingMonth} ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' and ${t.recordingId} is null)
      or (${t.type} = 'recording' and ${t.recordingId} is not null and ${t.batchId} is null)`,
  ),
]);

export const paymentReviews = pgTable("payment_reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  paymentId: uuid("payment_id").notNull().references(() => paymentSubmissions.id),
  adminId: uuid("admin_id").notNull().references(() => users.id),
  decision: paymentStatusEnum("decision").notNull(),
  reason: text("reason"),
  createdAt: createdAt(),
});

export const enrollments = pgTable("enrollments", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => users.id),
  batchId: uuid("batch_id").notNull().references(() => batches.id),
  billingMonth: text("billing_month").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  sourcePaymentId: uuid("source_payment_id").notNull().unique().references(() => paymentSubmissions.id),
}, (t) => [
  uniqueIndex("enrollments_unique").on(t.studentId, t.batchId, t.billingMonth),
  index("enrollments_student_idx").on(t.studentId, t.expiresAt),
]);

export const videoEntitlements = pgTable("video_entitlements", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => users.id),
  recordingId: uuid("recording_id").notNull().references(() => recordings.id),
  sourcePaymentId: uuid("source_payment_id").notNull().unique().references(() => paymentSubmissions.id),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("video_ent_unique").on(t.studentId, t.recordingId)]);

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("notif_user_idx").on(t.userId, t.createdAt)]);

export const announcements = pgTable("announcements", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  published: boolean("published").notNull().default(false),
  createdAt: createdAt(),
});

export const academicResults = pgTable("academic_results", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentName: text("student_name").notNull(),
  examYear: integer("exam_year").notNull(),
  result: text("result").notNull(),
  rank: text("rank"),
  photoKey: text("photo_key"),
  published: boolean("published").notNull().default(false),
});

export const testimonials = pgTable("testimonials", {
  id: uuid("id").primaryKey().defaultRandom(),
  authorName: text("author_name").notNull(),
  body: text("body").notNull(),
  published: boolean("published").notNull().default(false),
});

export const contactInquiries = pgTable("contact_inquiries", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  message: text("message").notNull(),
  createdAt: createdAt(),
});

export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: uuid("actor_id").references(() => users.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  meta: jsonb("meta"),
  createdAt: createdAt(),
}, (t) => [index("audit_created_idx").on(t.createdAt)]);
