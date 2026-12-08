import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ command, mode }) => {
  const port = Number(loadEnv(mode, process.cwd(), "").PORT);
  if (command === "serve" && !port) throw new Error("PORT is not set in .env");
  return {
    plugins: [
      // @vitejs/plugin-react より前に置く決まりがある
      tanstackRouter({
        target: "react",
        autoCodeSplitting: true,
        // 既定値は ESLint と JetBrains の IDE 向けのコメントも書き込む
        routeTreeFileHeader: ["// @ts-nocheck"],
      }),
      react(),
      tailwindcss(),
      cloudflare(),
    ],
    server: { port, strictPort: true },
  };
});
