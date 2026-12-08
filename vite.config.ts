import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ command, mode }) => {
  const port = Number(loadEnv(mode, process.cwd(), "").PORT);
  if (command === "serve" && !port) throw new Error("PORT is not set in .env");
  return {
    plugins: [react(), cloudflare()],
    server: { port, strictPort: true },
  };
});
