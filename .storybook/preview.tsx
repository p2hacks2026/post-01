import type { Preview } from "@storybook/react-vite";
import { NoticeProvider } from "../src/components/Notice";
import "../src/styles/index.css";

const preview: Preview = {
  // index.css の #root { isolation: isolate; } は、ルート要素が #storybook-root の Storybook では効かない
  // 知らせはアプリでは最上位のルートで出すので、stories でも画面の外側に置く
  decorators: [
    (Story) => (
      <NoticeProvider>
        <div className="isolate">
          <Story />
        </div>
      </NoticeProvider>
    ),
  ],
};

export default preview;
