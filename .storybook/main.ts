import type { StorybookConfig } from "@storybook/react-vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { mergeConfig } from "vite";
import svgr from "vite-plugin-svgr";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.tsx"],
  framework: "@storybook/react-vite",
  core: {
    builder: {
      name: "@storybook/builder-vite",
      // vite.config.ts は Worker を動かす Cloudflare のプラグインと、.env の PORT の確認を含む。
      // stories には要らないので読み込まず、必要なプラグインだけを viteFinal で足す
      options: { viteConfigPath: null },
    },
  },
  viteFinal: (config) =>
    mergeConfig(config, {
      plugins: [react(), svgr(), tailwindcss()],
      resolve: { tsconfigPaths: true },
    }),
};

export default config;
