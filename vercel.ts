// Build from the workspace root so Vite can resolve @ag/shared.
const worker = process.env.WORKER_ORIGIN?.trim();
const rewrites = [];

if (worker) {
  const url = new URL(worker);
  if (url.protocol !== "https:" || ![url.origin, url.origin + "/"].includes(worker)) {
    throw new Error("WORKER_ORIGIN must be an HTTPS origin without a path, query or credentials.");
  }
  if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY for the live frontend.");
  }
  rewrites.push({ source: "/api/:path*", destination: `${url.origin}/api/:path*` });
}

export const config = {
  framework: null,
  installCommand: "npx --yes pnpm@12.21.0 --filter @ag/web... install --frozen-lockfile",
  // npm runs in frontend/. Vercel reads the output from the repository root.
  buildCommand: "npm --prefix frontend run build -- --outDir ../dist" + (worker ? "" : " --mode pages"),
  outputDirectory: "dist",
  rewrites: [
    ...rewrites,
    { source: "/(.*)", destination: "/index.html" },
  ],
};
