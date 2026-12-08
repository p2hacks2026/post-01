import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { CommentScreen } from "./CommentScreen";
// スライドの画像を返すルート（#86）ができるまでの代わり。Figma のコメント画面にあるスライドを WebP にした
import mockSlideUrl from "./mock-slide.webp";

const meta = {
  component: CommentScreen,
  parameters: { layout: "fullscreen" },
  args: {
    slideImageUrl: mockSlideUrl,
    onSlidePress: fn(),
    kindBarDisabled: false,
  },
} satisfies Meta<typeof CommentScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const KindBarDisabled: Story = {
  args: { kindBarDisabled: true },
};
