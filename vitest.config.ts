import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
  resolve: { tsconfigPaths: true },
  test: { include: ["{src,worker,shared}/**/*.test.{ts,tsx}"] },
});
