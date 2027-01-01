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
  // Keep the browser origin aligned with the Supabase redirect allowlist.
  server: {
    host: "127.0.0.1",
    port: 32456,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:8787" },
  },
}));
