import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { viteStaticCopy } from "vite-plugin-static-copy";

export default defineConfig(({ command, mode }) => {
  const port = Number(loadEnv(mode, process.cwd(), "").PORT);
  if (command === "serve" && !port) throw new Error("PORT is not set in .env");
  return {
    plugins: [
      tanstackRouter({
        target: "react",
        autoCodeSplitting: true,
      }),
      react(),
      tailwindcss(),
      // 手元では Workers AI につながず、AI を呼ぶと失敗して文章がそのまま言葉になる
      cloudflare({ remoteBindings: false }),
      // PDF.js が実行時に読むファイル。loadPdf.ts の PDFJS_ASSETS と同じ場所に置く
      viteStaticCopy({
        targets: ["cmaps", "iccs", "standard_fonts", "wasm"].map((dir) => ({
          src: `node_modules/pdfjs-dist/${dir}`,
          dest: "pdfjs",
          rename: { stripBase: 2 },
        })),
      }),
    ],
    resolve: { tsconfigPaths: true },
    build: { license: { fileName: "licenses.md" } },
    server: { port, strictPort: true },
  };
});
