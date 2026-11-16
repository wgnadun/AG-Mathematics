# Akila Gunawardhana Mathematics

Tuition website + student LMS. See [docs/PLAN.md](docs/PLAN.md) for architecture, data model, auth strategy and free-tier assessment, and [docs/architecture/project-structure.md](docs/architecture/project-structure.md) for the repo layout.

Stack: React/Vite/TS/Tailwind · Hono on Cloudflare Workers · Neon Postgres + Drizzle · R2 · Supabase Auth.

Layout: `frontend/` (SPA), `backend/` (Worker API), `shared/` (contracts). Run `pnpm install`, then `pnpm dev`.
