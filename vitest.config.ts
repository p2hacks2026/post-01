import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        extends: true,
        plugins: [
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
        test: {
          name: "worker",
          include: ["{worker,shared}/**/*.test.{ts,tsx}"],
          setupFiles: ["./worker/test-setup.ts"],
        },
      },
      {
        // workerd で動かすと変換に時間がかかるので、フロントエンドのテストは Node で動かす
        extends: true,
        test: {
          name: "src",
          include: ["src/**/*.test.{ts,tsx}"],
        },
      },
    ],
  },
});
