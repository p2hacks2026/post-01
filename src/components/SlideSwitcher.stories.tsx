import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { SlideSwitcher } from "./SlideSwitcher";

const loadFont = () => document.fonts.load('400 16px "Noto Sans JP"', "0123456789/");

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

export const Normal: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await loadFont();
    const previous = canvas.getByRole("button", { name: "前のスライド" });
    const next = canvas.getByRole("button", { name: "次のスライド" });
    await expect(previous).toBeEnabled();
    await expect(next).toBeEnabled();
    for (const button of [previous, next]) {
      const rect = button.getBoundingClientRect();
      await expect([rect.width, rect.height]).toEqual([44, 44]);
    }
    await userEvent.click(previous);
    await expect(args.onPrevious).toHaveBeenCalledOnce();
    await userEvent.click(next);
    await expect(args.onNext).toHaveBeenCalledOnce();
  },
};

export const First: Story = {
  args: { slideNumber: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "前のスライド" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "次のスライド" })).toBeEnabled();
  },
};

export const Last: Story = {
  args: { slideNumber: 12 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "前のスライド" })).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "次のスライド" })).toBeDisabled();
  },
};

export const SingleSlide: Story = {
  args: { slideNumber: 1, lastSlideNumber: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "前のスライド" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "次のスライド" })).toBeDisabled();
  },
};

function InteractiveSwitcher(args: Story["args"]) {
  const [slideNumber, setSlideNumber] = useState(args?.slideNumber ?? 1);
  const lastSlideNumber = args?.lastSlideNumber ?? 12;
  return (
    <SlideSwitcher
      slideNumber={slideNumber}
      lastSlideNumber={lastSlideNumber}
      onPrevious={() => {
        args?.onPrevious?.();
        setSlideNumber((n) => Math.max(1, n - 1));
      }}
      onNext={() => {
        args?.onNext?.();
        setSlideNumber((n) => Math.min(lastSlideNumber, n + 1));
      }}
    />
  );
}

export const StableWidth: Story = {
  args: { slideNumber: 1, lastSlideNumber: 12 },
  render: (args) => <InteractiveSwitcher {...args} />,
  play: async ({ canvas, userEvent }) => {
    await loadFont();
    const nav = canvas.getByRole("navigation", { name: "スライドの切り替え" });
    const previous = canvas.getByRole("button", { name: "前のスライド" });
    const next = canvas.getByRole("button", { name: "次のスライド" });
    const initialWidth = nav.getBoundingClientRect().width;
    const initialNextLeft = next.getBoundingClientRect().left;

    for (let current = 1; current < 12; current++) {
      await userEvent.click(next);
      await expect(nav.getBoundingClientRect().width).toBeCloseTo(initialWidth, 1);
      await expect(next.getBoundingClientRect().left).toBeCloseTo(initialNextLeft, 1);
    }

    await expect(next).toBeDisabled();
    const currentNumber = nav.querySelector("span > span")!;
    await expect(getComputedStyle(currentNumber).letterSpacing).toBe("normal");
    await expect(getComputedStyle(currentNumber).fontVariantNumeric).toBe("tabular-nums");
    await userEvent.click(previous);
    await expect(nav).toHaveTextContent("11/12");
  },
};

export const ThreeDigits: Story = {
  args: { slideNumber: 100, lastSlideNumber: 100 },
  play: async ({ canvas }) => {
    await loadFont();
    const nav = canvas.getByRole("navigation", { name: "スライドの切り替え" });
    await expect(nav).toHaveTextContent("100/100");
    await expect(canvas.getByRole("button", { name: "次のスライド" })).toBeDisabled();
  },
};
