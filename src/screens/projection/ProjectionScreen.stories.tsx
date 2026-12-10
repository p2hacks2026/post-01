import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ProjectionScreen } from "./ProjectionScreen";
import landscapeSlide from "./landscape-slide.webp";
import portraitSlide from "./portrait-slide.webp";

const meta = {
  component: ProjectionScreen,
  parameters: { layout: "fullscreen" },
  args: { onSlideKey: fn() },
} satisfies Meta<typeof ProjectionScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Preparing: Story = {
  args: { state: "preparing", joinOrigin: "https://example.com", joinCode: "abc123" },
};

export const Presenting: Story = {
  args: { state: "presenting", imageUrl: landscapeSlide, exclamations: [] },
};

export const WithExclamations: Story = {
  args: {
    state: "presenting",
    imageUrl: landscapeSlide,
    exclamations: [
      { id: "1", kind: "wa", position: { x: 0.25, y: 0.3 } },
      { id: "2", kind: "atsui", position: { x: 0.7, y: 0.65 } },
      { id: "3", kind: "naichau", position: { x: 1, y: 1 } },
    ],
  },
};

export const Ended: Story = {
  args: { state: "ended", imageUrl: portraitSlide },
};
