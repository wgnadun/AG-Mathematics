import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (mode !== "pages" && id.includes("/node_modules/@supabase/")) return "supabase";
        },
      },
    },
  },
  // `wrangler dev` (backend/) serves the API on 8787
  server: { proxy: { "/api": "http://127.0.0.1:8787" } },
}));
