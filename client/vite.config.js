import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Proxies /api and /uploads requests to the Express/Multer backend during
// development, so the frontend can just call relative paths like "/api/upload".
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
      "/uploads": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
