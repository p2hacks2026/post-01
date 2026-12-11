import type { Meta, StoryObj } from "@storybook/react-vite";
import { SlideNumber } from "./SlideNumber";

const meta = {
  component: SlideNumber,
  decorators: [
    (Story) => (
      <div className="flex bg-dark-bg p-12">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SlideNumber>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { number: 1, selected: false } };

export const Selected: Story = { args: { number: 12, selected: true } };
