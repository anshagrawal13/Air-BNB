import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The React app runs on http://localhost:5173 and talks to the Express API
// (default http://localhost:8080/api, set by VITE_API_URL in clients/.env).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true, // fail loudly instead of silently using another port (CORS expects 5173)
  },
  preview: {
    port: 4173,
  },
});
