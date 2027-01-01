# Akila Gunawardhana Mathematics

Tuition website + student LMS. See [docs/PLAN.md](docs/PLAN.md) for architecture, data model, auth strategy and free-tier assessment, and [docs/architecture/project-structure.md](docs/architecture/project-structure.md) for the repo layout.

Stack: React/Vite/TS/Tailwind · Hono on Cloudflare Workers · Neon Postgres + Drizzle · R2 · Supabase Auth.

Layout: `frontend/` (SPA), `backend/` (Worker API), `shared/` (contracts). Run `pnpm install`, then `pnpm dev`.

## Vercel

In [Vercel New Project](https://vercel.com/new), import `wgnadun/AG-Mathematics` with the root directory set to `.` and the framework preset set to **Other**. Leave the install, build and output overrides off. `vercel.ts` builds the frontend into the repository's root `dist/` directory. Direct links such as `/classes` work on refresh. GitHub Pages and Cloudflare continue to use `frontend/dist`.

The default deployment uses the sample catalogue with accounts, payments and messaging disabled. No environment variables are needed for this preview. Projects with the root directory set to `frontend` use `frontend/vercel.json` for the static preview and publish `frontend/dist`. Use the repository root for the optional Worker integration.

To connect a deployed Cloudflare Worker, set all three variables in Vercel for the desired environment and redeploy.

| Variable | Value |
| --- | --- |
| `WORKER_ORIGIN` | The Worker's HTTPS origin without `/api` |
| `VITE_SUPABASE_URL` | Supabase project URL used by the Worker |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase browser publishable key |

Vercel forwards `/api/*` to the Worker. Keep database credentials and R2 bindings on Cloudflare. Set the Supabase Auth site URL to the production site and allow its `/student/dashboard` redirect for Google sign-in.

## GitHub Pages

Pushes to `main` publish the [static preview](https://wgnadun.github.io/AG-Mathematics/) through GitHub Actions. Run `pnpm --filter @ag/web run build:pages` to reproduce it. This build uses hash routing and a sample catalogue. Accounts, payments and messaging require the full Worker deployment. Use the regular frontend build for that deployment.
