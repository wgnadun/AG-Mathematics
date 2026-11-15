# Akila Gunawardhana Mathematics — Technical Plan (Phase 1)

Status: Phase 1 in progress. Repository started empty (only LICENSE/README). **No logo, teacher photo or reference images exist in the repo yet** — see "Open inputs".

## 1. Architecture

```
 Browser (React SPA, Vite)
   │  static assets  ──────────────►  Cloudflare Workers Static Assets (apps/web build)
   │  /api/*  (Bearer = Supabase JWT)
   ▼
 Cloudflare Worker (Hono, apps/api)  ── one Worker serves assets + API
   ├─ middleware: secure headers, CORS(same-origin), rate-limit, auth (JWT verify via JWKS/jose), RBAC
   ├─ routes → services → repositories (Drizzle)
   ├─ Neon Postgres (serverless driver, pooled connection string)  application data, roles, entitlements, audit
   ├─ R2 (private)   payment slips; public bucket/paths for gallery/teacher images
   ├─ Supabase Auth  identity only (email/password, verify, reset) — JWT issuer
   ├─ Zoom           meeting details stored server-side; returned only to eligible students
   └─ YouTube        unlisted video IDs stored server-side; returned only to entitled students
```

Single Worker (assets + API) keeps same-origin, no CORS, one deploy, one free-tier quota.

## 2. Public sitemap
`/` Home · `/about` · `/classes` · `/classes/:slug` · `/schedule` · `/results` · `/gallery` · `/contact` · `/faq` · `/login` · `/register` · `/forgot-password` · `/privacy` · `/terms` · `/refund-policy` · `*` 404 · error boundary.

## 3. Portals
Student (`/student/…`): dashboard, classes (explore), my-classes, schedule, live, recordings, payments, notifications, profile, support.
Admin (`/admin/…`): dashboard, students, courses, batches, schedules, live-sessions, monthly-payments, recording-payments, enrollments, recordings, announcements, results, gallery, messages, reports, settings, audit-logs.

## 4. Data model (Neon Postgres, Drizzle) — relationships
- `users` (id = Supabase `sub`, email, role: student|admin) 1─1 `student_profiles` / `admin_profiles`
- `courses` 1─N `batches` 1─N `class_schedules`; `batches` 1─N `live_sessions`
- `payment_submissions` (type: `monthly`|`recording`, batch_id | recording_id, billing_month `YYYY-MM`, amount_minor INTEGER, status, slip_key, unique pending per (student,target,month)) 1─N `payment_reviews`
- `enrollments` (student, batch, billing_month, starts_at, expires_at, source_payment_id UNIQUE) — UNIQUE(student,batch,billing_month) prevents duplicates
- `recordings` (batch, youtube_id, price_minor default 10000 = LKR 100, published) · `video_entitlements` UNIQUE(student,recording, source_payment_id)
- `notifications`, `announcements`, `academic_results`, `testimonials`, `contact_inquiries`, `site_content` (key/JSON), `settings`, `audit_logs`
- Money: integer minor units (cents). Times: UTC ISO/epoch ints, rendered Asia/Colombo.
- Approval runs in one atomic transaction (Drizzle `neon-http` `db.batch([...])`, or the WebSocket `Pool` driver for interactive transactions): conditional `UPDATE … WHERE status='pending' RETURNING`, insert review, insert entitlement, insert audit. A duplicate approval updates 0 rows and is rejected. Money columns are `integer` minor units; enums are Postgres enums or CHECK constraints; timestamps are `timestamptz`.

## 5. AuthN / AuthZ
1. Supabase Auth issues JWT. Worker verifies signature with `jose` against project JWKS (cached), checks `iss`, `aud`, `exp`.
2. On first verified request, upsert `users` row with role `student`. Admin role only set in Neon (seed/admin tool) — never from token claims.
3. Middleware: `requireAuth` → `requireRole('admin')`. Object-level checks in services (student_id = caller).
4. Entitlement checks (enrollment active & batch match & join window; video entitlement) only in backend.
5. Rate limits: Workers rate-limiting binding for auth-adjacent/public forms; Turnstile (free) on contact/register.
6. Supabase free projects pause after ~1 week inactivity — mitigations documented in `docs/COSTS.md` (keep-alive cron trigger; fallback evaluation: Better Auth on Neon).

## 6. Design spec (summary)
Tokens: red #ED101B (hover #C8101A), black #101014, surface #19191D, light #F5F5F6, border #E5E5E7, muted #686872. Inter + Noto Sans Sinhala. Mobile-first, 16px gutters, 44px touch targets, WCAG AA, restrained motion (respects `prefers-reduced-motion`). Login is a full page: split layout ≥lg, compact centered form on mobile.

## 7. Free-tier / cost assessment (verify before launch — limits change)
| Service | Free allowance (to verify) | Risk |
|---|---|---|
| Workers | ~100k req/day, 10 ms CPU/req | Keep handlers light; static assets are free/unmetered |
| Neon Postgres (Free) | ~0.5 GB storage per project, limited compute hours; compute autosuspends after ~5 min idle (cold start of a few hundred ms on first request) | Verify current limits; pooled connection string; keep queries indexed and paginated |
| R2 | 10 GB, 1M class A / 10M class B ops/mo | Requires a payment method on the account; no egress fees |
| Supabase Auth | 50k MAU; project pauses when inactive | Keep-alive; email rate limits on default SMTP |
| Turnstile | free | — |
| Zoom | Basic plan: 40-min cap on group meetings | **Likely needs paid Zoom** (not an infra cost we control) |
| Domain | `*.workers.dev` initially | custom domain is a paid extra |
Not silently enabled: R2 requires billing details on file (still $0 within quota) — documented in setup.

## 8. Phases
1 Architecture + scaffold → 2 Design system & public site → 3 Auth → 4 Student dashboard → 5 Admin core → 6 Monthly payments → 7 Zoom → 8 Recordings → 9 CMS/reports → 10 Tests, security, perf, deploy. Each phase ends with the report format requested (features, files, DB changes, tests, issues, manual setup, remaining).

## Open inputs needed from the owner
- Original logo (SVG/PNG), teacher photo(s), real bio/qualifications/contact numbers/WhatsApp/locations, bank details, fee amounts, real results. **None will be invented**; placeholders are clearly marked and editable via admin CMS.
- Supabase project (URL, anon key, JWKS), Cloudflare account, Zoom account details.
- viduna.lk was not yet reviewed in this session; it will be studied for layout inspiration only (no copying).
