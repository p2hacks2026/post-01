import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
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
          name: "workerd",
          include: ["{src,worker,shared}/**/*.test.{ts,tsx}"],
          setupFiles: ["./worker/test-setup.ts"],
        },
      },
      {
        test: {
          name: "node",
          include: ["scripts/**/*.test.js"],
          environment: "node",
          // 検査が起動する TypeScript のプロセスが CPU を使い、workerd のテストが時間切れになるので、workerd のあとに動かす
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
