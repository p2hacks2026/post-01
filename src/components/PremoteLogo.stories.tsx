import type { Meta, StoryObj } from "@storybook/react-vite";
import { PremoteLogo } from "./PremoteLogo";

const meta = {
  component: PremoteLogo,
} satisfies Meta<typeof PremoteLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {
  args: { tone: "light" },
  decorators: [
    (Story) => (
      <div className="flex bg-light-bg p-12 text-[28px]">
        <Story />
      </div>
    ),
  ],
};

export const Dark: Story = {
  args: { tone: "dark" },
  decorators: [
    (Story) => (
      <div className="flex bg-dark-bg p-12 text-[28px]">
        <Story />
      </div>
    ),
  ],
};
