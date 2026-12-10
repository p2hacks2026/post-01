import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { SlideSwitcher } from "./SlideSwitcher";

const meta = {
  component: SlideSwitcher,
  decorators: [
    (Story) => (
      <div className="bg-dark-bg p-8">
        <Story />
      </div>
    ),
  ],
  args: { slideNumber: 4, lastSlideNumber: 12, onPrevious: fn(), onNext: fn() },
} satisfies Meta<typeof SlideSwitcher>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Normal: Story = {};

export const First: Story = { args: { slideNumber: 1 } };

export const Last: Story = { args: { slideNumber: 12 } };
