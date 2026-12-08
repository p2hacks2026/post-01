import type { Preview } from "@storybook/react-vite";
import "../src/styles/index.css";

const preview: Preview = {
  // index.css の #root { isolation: isolate; } は、ルート要素が #storybook-root の Storybook では効かない
  decorators: [
    (Story) => (
      <div className="isolate">
        <Story />
      </div>
    ),
  ],
};

export default preview;
