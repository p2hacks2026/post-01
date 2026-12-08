import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  mockEdgeCaseExclamations,
  mockExclamations,
  mockSlides,
  MOCK_TIME_ORIGIN,
} from "./mock/stories";
import { ReviewSlideGroup } from "./ReviewSlideGroup";

const meta = {
  component: ReviewSlideGroup,
  decorators: [
    (Story) => (
      <div className="max-w-5xl bg-neutral-100 p-6">
        <Story />
      </div>
    ),
  ],
  args: {
    imageUrl: mockSlides(1)[0]!.imageUrl,
    slideNumber: 1,
    exclamations: mockExclamations(1, 4),
    timeOrigin: MOCK_TIME_ORIGIN,
  },
} satisfies Meta<typeof ReviewSlideGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Few: Story = {};

export const Empty: Story = {
  args: { exclamations: [] },
};

export const Many: Story = {
  args: { exclamations: mockExclamations(1, 60) },
};

export const EdgeCases: Story = {
  args: { exclamations: mockEdgeCaseExclamations(1) },
};
