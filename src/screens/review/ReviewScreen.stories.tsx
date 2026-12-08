import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  mockEdgeCaseExclamations,
  mockExclamations,
  mockSlides,
  MOCK_TIME_ORIGIN,
} from "./mock/stories";
import { ReviewScreen } from "./ReviewScreen";

const meta = {
  component: ReviewScreen,
  parameters: { layout: "fullscreen" },
  args: {
    slides: mockSlides(8),
    exclamations: [
      ...mockExclamations(1, 3),
      ...mockExclamations(3, 12, 120),
      ...mockExclamations(4, 128, 400),
      ...mockExclamations(5, 5, 3400),
      ...mockExclamations(7, 1, 4000),
      ...mockExclamations(8, 42, 4100),
    ],
    timeOrigin: MOCK_TIME_ORIGIN,
    onExportHtml: fn(),
    exportHtmlDisabled: false,
  },
} satisfies Meta<typeof ReviewScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const EdgeCases: Story = {
  args: { slides: mockSlides(1), exclamations: mockEdgeCaseExclamations(1) },
};

export const ManySlides: Story = {
  args: {
    slides: mockSlides(60),
    exclamations: Array.from({ length: 60 }, (_, index) =>
      mockExclamations(index + 1, (index * 37) % 25, index * 60),
    ).flat(),
  },
};

export const NoExclamations: Story = {
  args: { exclamations: [] },
};

export const NoSlides: Story = {
  args: { slides: [], exclamations: [] },
};

export const ExportHtmlDisabled: Story = {
  args: { exportHtmlDisabled: true },
};
