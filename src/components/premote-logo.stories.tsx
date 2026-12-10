import type { Meta, StoryObj } from "@storybook/react-vite";
import PremoteLogo from "./premote-logo.svg?react";

const meta = {
  component: PremoteLogo,
} satisfies Meta<typeof PremoteLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnLight: Story = {
  decorators: [
    (Story) => (
      <div className="flex bg-light-bg p-12 text-[28px] text-light-text">
        <Story />
      </div>
    ),
  ],
};

export const OnDark: Story = {
  decorators: [
    (Story) => (
      <div className="flex bg-dark-surface p-12 text-[28px] text-dark-text">
        <Story />
      </div>
    ),
  ],
};
