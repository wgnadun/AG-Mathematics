import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // `wrangler dev` (apps/api) serves the API on 8787
  server: { proxy: { "/api": "http://127.0.0.1:8787" } },
});
