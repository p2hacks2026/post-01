import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { ReactionCounts } from "./ReactionCounts";

const meta = {
  component: ReactionCounts,
  decorators: [
    (Story) => (
      <div className="flex bg-dark-surface p-12">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ReactionCounts>;

export default meta;
type Story = StoryObj<typeof meta>;

// キーの順によらず、種類の定義の順に並ぶ
export const Default: Story = {
  args: { counts: { omoshiroi: 2, wa: 5 } },
  play: async ({ canvas }) => {
    const items = canvas.getAllByRole("listitem");
    await expect(items.map((item) => item.textContent)).toEqual(["5", "2"]);
    await expect(canvas.getAllByRole("img").map((img) => img.getAttribute("alt"))).toEqual([
      "ワァ！",
      "オモシロイ！",
    ]);
  },
};

export const AllKinds: Story = {
  args: { counts: { wa: 12, atsui: 3, omoshiroi: 1, naruhodo: 8, naichau: 2, kininaru: 100 } },
};

// どの種類も0件なら何も描かない
export const Empty: Story = {
  args: { counts: {} },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("list")).toBeNull();
  },
};

// 押せる形では、自分が付けた種類を枠で囲み、押すとその種類を知らせる
export const Toggleable: Story = {
  args: {
    counts: { omoshiroi: 4, atsui: 1 },
    mine: new Set(["omoshiroi"]),
    onToggle: fn(),
  },
  play: async ({ canvas, args }) => {
    const [atsui, omoshiroi] = canvas.getAllByRole("button");
    await expect(omoshiroi).toHaveAttribute("aria-pressed", "true");
    await expect(atsui).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(atsui!);
    await expect(args.onToggle).toHaveBeenCalledWith("atsui");
  },
};
