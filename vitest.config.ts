import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import svgr from "vite-plugin-svgr";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    svgr(),
    cloudflareTest(async () => ({
      wrangler: { configPath: "./wrangler.jsonc" },
      // Workers AI は手元で動かないので、テストではつながず、呼び出しをモックにする
      remoteBindings: false,
      miniflare: {
        bindings: {
          TEST_MIGRATIONS: await readD1Migrations({
            migrationsDir: "migrations",
            migrationsPattern: "migrations/*/migration.sql",
          }),
        },
      },
    })),
  ],
  resolve: { tsconfigPaths: true },
  test: {
    include: ["{src,worker,shared}/**/*.test.{ts,tsx}"],
    setupFiles: ["./worker/test-setup.ts"],
  },
});
