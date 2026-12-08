import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { type ReviewSlide, ReviewScreen } from "./ReviewScreen";

// 一覧用の画像の代わりに、番号を書いた 16:9 の画像を作る
function mockSlides(exclamationCounts: number[]): ReviewSlide[] {
  return exclamationCounts.map((exclamationCount, index) => ({
    thumbnailUrl: `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#e5e5e5"/><text x="80" y="56" font-size="32" text-anchor="middle" fill="#7f7f7f">${index + 1}</text></svg>`,
    )}`,
    exclamationCount,
  }));
}

const meta = {
  component: ReviewScreen,
  parameters: { layout: "fullscreen" },
  args: {
    slides: mockSlides([3, 0, 12, 128, 5, 0, 1, 42]),
    onExportHtml: fn(),
    exportHtmlDisabled: false,
  },
} satisfies Meta<typeof ReviewScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ManySlides: Story = {
  args: { slides: mockSlides(Array.from({ length: 60 }, (_, index) => (index * 37) % 250)) },
};

export const OneSlide: Story = {
  args: { slides: mockSlides([7]) },
};

export const NoSlides: Story = {
  args: { slides: [] },
};

export const ExportHtmlDisabled: Story = {
  args: { exportHtmlDisabled: true },
};
