# Project structure

pnpm monorepo with three workspace packages. The Worker serves the built frontend as static assets and the API under `/api/*` (see `backend/wrangler.toml`).

```text
frontend/   @ag/web    React + Vite + Tailwind SPA
  src/app/config        runtime config (config.ts)
  src/components/shared reusable UI (Section, Status, ClassCover)
  src/features/         auth, admin, courses, enrollments, live-classes,
                        payments, public-site, students  (pages + feature components)
  src/layouts/          PublicLayout, PortalLayout
  src/lib/api|supabase  API client, Supabase browser client
  src/main.tsx          entry + router
backend/    @ag/api    Hono on Cloudflare Workers, Drizzle + Neon Postgres
  src/config/env.ts     bindings/env types
  src/middleware/       auth (Supabase JWT)
  src/features/         admin, students, public-site, media (route modules),
                        payments, live-classes (domain services + tests)
  src/integrations/     supabase (admin API), zoom, r2 (upload validation)
  src/db/               Drizzle client + schema
  src/index.ts          Worker entry
  migrations/           Drizzle SQL migrations (unchanged content)
  seeds/dummy.mjs       demo data script
  wrangler.toml, drizzle.config.ts, .dev.vars.example
shared/     @ag/shared  zod schemas / types / constants used by both apps
```

## Commands (run from repo root)

| Task | Command |
|---|---|
| Dev (both) | `pnpm dev` (or `pnpm dev:frontend` / `pnpm dev:backend`) |
| Build frontend | `pnpm build:frontend` → `frontend/dist` |
| Build backend (wrangler dry-run bundle) | `pnpm build:backend` |
| Typecheck / tests | `pnpm typecheck` / `pnpm test` |
| Deploy | `pnpm deploy` (builds frontend, then `wrangler deploy`) |
| DB migrations | `pnpm --filter @ag/api db:generate` / `db:migrate` |
| Seed demo data | `node backend/seeds/dummy.mjs` |

## Notes and deliberate deviations from the target tree

- Stack is Neon Postgres + Drizzle (not D1); R2, Supabase Auth, Zoom are preserved. There is no YouTube integration in the codebase.
- Backend route modules are organised by audience (admin / student / public / media), not by domain. Splitting them by domain would change code, not just move it, so it was left for a follow-up.
- `wrangler.toml` was kept instead of converting to `wrangler.jsonc` (same settings; only the assets path changed to `../frontend/dist`).
- No shadcn/ui, ESLint, or e2e tests exist in the repo, so `components/ui`, lint and `tests/e2e` were not created.
- Package names (`@ag/web`, `@ag/api`, `@ag/shared`) are unchanged.
