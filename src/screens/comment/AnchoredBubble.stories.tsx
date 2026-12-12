import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AnchoredBubble } from "./AnchoredBubble";

const meta = {
  component: AnchoredBubble,
  decorators: [
    (Story) => (
      <div className="relative h-[300px] w-[480px] bg-[#f0f0f0]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AnchoredBubble>;

export default meta;
type Story = StoryObj<typeof meta>;

// 置いた直後は、キャラクターを出して吹き出しをキャラクターに向ける
export const JustPlaced: Story = {
  args: { position: { x: 0.2, y: 0.6 }, text: "コメントコメント", character: "naruhodo" },
};

// そのあとは、吹き出しを点に向ける
export const OnDot: Story = {
  args: { position: { x: 0.2, y: 0.6 }, text: "コメントコメント" },
};

// スライドの右端に近いときは左に出し、長い文章は折り返す
export const NearRightEdge: Story = {
  args: {
    position: { x: 0.9, y: 0.5 },
    text: "コメントコメントコメントコメントコメントコメントコメントコメントコメントコメント",
  },
  play: async ({ canvas }) => {
    const bubble = canvas.getByText(/コメント/);
    const anchor = bubble.parentElement!.parentElement!;
    await expect(bubble.getBoundingClientRect().right).toBeLessThan(
      anchor.getBoundingClientRect().left,
    );
    await expect(bubble.getBoundingClientRect().width).toBeLessThanOrEqual(242);
  },
};

export const OnDarkSlide: Story = {
  args: { position: { x: 0.2, y: 0.6 }, text: "コメントコメント", character: "atsui" },
  decorators: [
    (Story) => (
      <div className="absolute inset-0 bg-[#1a1a1a]">
        <Story />
      </div>
    ),
  ],
};
