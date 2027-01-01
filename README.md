# Akila Gunawardhana Mathematics

Tuition website + student LMS. See [docs/PLAN.md](docs/PLAN.md) for architecture, data model, auth strategy and free-tier assessment, and [docs/architecture/project-structure.md](docs/architecture/project-structure.md) for the repo layout.

Stack: React/Vite/TS/Tailwind · Hono on Cloudflare Workers · Neon Postgres + Drizzle · R2 · Supabase Auth.

Layout: `frontend/` (SPA), `backend/` (Worker API), `shared/` (contracts). Run `pnpm install`, then `pnpm dev`.

## Google and email sign-in

Use the regular frontend with a running Worker. A static preview deliberately disables accounts. Check that `/api/health` on the frontend returns JSON with `ok` set to true.

1. Use the same active Supabase project for both services. Set `VITE_SUPABASE_URL` and its matching browser publishable key in `frontend/.env.local`. Set `SUPABASE_URL` to the same origin without a trailing slash in `backend/.dev.vars`. Restart both services after changing these files.
2. In Google Cloud, register the callback shown on the Supabase Google provider page as an authorized redirect URI for a web OAuth client. For a standard project it ends in `/auth/v1/callback`. Enable Google in Supabase Auth and enter the Google client ID and secret there. Keep the secret out of Vite.
3. In Supabase Auth URL Configuration, add `http://127.0.0.1:32456/student/dashboard` and `http://127.0.0.1:32456/reset-password` to Redirect URLs. Vite uses this fixed local origin and stops if the port is taken. For a local-only project, set Site URL to `http://127.0.0.1:32456`. For a shared project, keep the production Site URL and its redirects. Open the app at `http://127.0.0.1:32456/login`. PKCE requires confirmation and reset links to open in the same browser profile that initiated the request.
4. If the project hostname fails DNS resolution, check the project status and URL in Supabase. If authentication succeeds but the account fails to load, check the Worker's Supabase issuer, JWKS endpoint and database connection. The Worker uses the Supabase user ID to locate the local account.

See the [Supabase Google setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) and [redirect URL settings](https://supabase.com/docs/guides/auth/redirect-urls).

## Vercel

In [Vercel New Project](https://vercel.com/new), import `wgnadun/AG-Mathematics` with the root directory set to `.` and the framework preset set to **Other**. Leave the install, build and output overrides off. `vercel.ts` builds the frontend into the repository's root `dist/` directory. Direct links such as `/classes` work on refresh. GitHub Pages and Cloudflare continue to use `frontend/dist`.

The default deployment uses the sample catalogue with accounts, payments and messaging disabled. No environment variables are needed for this preview. Projects with the root directory set to `frontend` use `frontend/vercel.json` for the static preview and publish `frontend/dist`. Use the repository root for the optional Worker integration.

To connect a deployed Cloudflare Worker, set all three variables in Vercel for the desired environment and redeploy.

| Variable | Value |
| --- | --- |
| `WORKER_ORIGIN` | The Worker's HTTPS origin without `/api` |
| `VITE_SUPABASE_URL` | Supabase project URL used by the Worker |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase browser publishable key |

Vercel forwards `/api/*` to the Worker. Keep database credentials and R2 bindings on Cloudflare. Set the Supabase Auth site URL to the production site and allow its `/student/dashboard` redirect for Google sign-in. Add the deployed site's `/reset-password` URL to the Supabase redirect allowlist for email password recovery.

## GitHub Pages

Pushes to `main` publish the [static preview](https://wgnadun.github.io/AG-Mathematics/) through GitHub Actions. Run `pnpm --filter @ag/web run build:pages` to reproduce it. This build uses hash routing and a sample catalogue. Accounts, payments and messaging require the full Worker deployment. Use the regular frontend build for that deployment.
