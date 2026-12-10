import "@fontsource/noto-sans-jp/700.css";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import { PresenterTimer } from "./PresenterTimer";

const meta = {
  component: PresenterTimer,
  decorators: [
    (Story) => (
      <div className="flex w-70 bg-dark-bg p-4">
        <Story />
      </div>
    ),
  ],
  args: { onStart: fn() },
} satisfies Meta<typeof PresenterTimer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BeforeStart: Story = {
  args: { elapsedTime: null },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "発表計測スタート" }));
    await expect(args.onStart).toHaveBeenCalledOnce();
  },
};

export const Running: Story = {
  args: { elapsedTime: "0:12" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("timer", { name: "経過時間" })).toHaveTextContent("0:12");
  },
};

export const NotLoaded: Story = { args: { elapsedTime: undefined } };
