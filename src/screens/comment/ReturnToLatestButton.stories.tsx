import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ReturnToLatestButton } from "./ReturnToLatestButton";

const meta = {
  component: ReturnToLatestButton,
  parameters: {
    layout: "centered",
    backgrounds: { default: "dark" },
  },
  decorators: [
    (Story) => (
      <div className="bg-dark-bg p-10">
        <Story />
      </div>
    ),
  ],
  args: {
    hasUpdate: false,
    onClick: fn(),
  },
} satisfies Meta<typeof ReturnToLatestButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithUpdate: Story = {
  args: {
    hasUpdate: true,
  },
};
