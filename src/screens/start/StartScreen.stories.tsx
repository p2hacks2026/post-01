import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { StartScreen } from "./StartScreen";

const meta = {
  component: StartScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof StartScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Form: Story = {
  args: { view: "form", onJoin: fn() },
};

export const Waiting: Story = {
  args: { view: "waiting", resuming: false },
};

// 一度始まった発表が準備に戻っている間
export const WaitingToResume: Story = {
  args: { view: "waiting", resuming: true },
};
