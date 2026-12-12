import type { Meta, StoryObj } from "@storybook/react-vite";
import { CursorDraftPreview } from "./CursorDraftPreview";
import slideImageUrl from "./slide-sample.svg";

const meta = {
  component: CursorDraftPreview,
  decorators: [
    (Story) => (
      <div className="flex min-h-[640px] items-center justify-center overflow-hidden bg-dark-bg p-8">
        <div className="relative aspect-video w-[1000px]">
          <img src={slideImageUrl} alt="" className="size-full object-cover" />
          <Story />
        </div>
      </div>
    ),
  ],
  args: {
    position: { x: 0.5, y: 0.5 },
    kindId: "wa",
    text: "コメントコメント",
  },
} satisfies Meta<typeof CursorDraftPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const EmptyDraftGhost: Story = {
  args: {
    position: { x: 0.5, y: 0.5 },
    kindId: "naruhodo",
    text: "",
  },
};

export const NearRightEdge: Story = {
  args: {
    position: { x: 0.92, y: 0.5 },
    kindId: "atsui",
    text: "右端では左側に折り返すプレビュー",
  },
};

export const LongText: Story = {
  args: {
    position: { x: 0.4, y: 0.5 },
    kindId: "omoshiroi",
    text: "100文字に近い長めの文章を書いている途中でもスライドの上で読みやすく折り返して見えるプレビュー表示",
  },
};
