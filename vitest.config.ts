import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest(async () => ({
      wrangler: { configPath: "./wrangler.jsonc" },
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
