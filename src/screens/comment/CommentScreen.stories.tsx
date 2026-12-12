import type { Exclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fireEvent, fn, userEvent, within } from "storybook/test";
import { CommentScreen } from "./CommentScreen";
import slideImageUrl from "./slide-sample.svg";

function makeNumberedSlideUrl(label: string, accent: string) {
  const svg = `<svg width="1920" height="1080" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="1920" height="1080" fill="#F0F0F0"/>
    <rect x="120" y="96" width="220" height="56" rx="14" fill="${accent}"/>
    <text x="230" y="135" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="30" font-weight="700">${label}</text>
    <rect x="461" y="388" width="60" height="336" fill="#A8A8A8"/>
    <rect x="547" y="421" width="60" height="303" fill="#A8A8A8"/>
    <rect x="632" y="493" width="60" height="231" fill="#A8A8A8"/>
    <rect x="717" y="610" width="60" height="114" fill="#A8A8A8"/>
    <rect x="802" y="640" width="60" height="84" fill="#A8A8A8"/>
    <rect x="887" y="703" width="60" height="21" fill="#A8A8A8"/>
    <rect x="1087" y="388" width="490" height="71" rx="20" fill="#C6C6C6"/>
    <rect x="1087" y="480" width="305" height="30" rx="15" fill="${accent}"/>
    <rect x="1087" y="594" width="490" height="71" rx="20" fill="#C6C6C6"/>
    <rect x="1087" y="686" width="305" height="30" rx="15" fill="${accent}"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const THREE_SLIDES = [
  { slideNumber: 1, imageUrl: makeNumberedSlideUrl("Slide 1", "#67DD30") },
  { slideNumber: 2, imageUrl: slideImageUrl },
  { slideNumber: 3, imageUrl: makeNumberedSlideUrl("Slide 3", "#FF2D42") },
];

const meta = {
  component: CommentScreen,
  parameters: { layout: "fullscreen" },
  args: {
    slideNumber: 1,
    slideImageUrl,
    exclamations: [],
    onSubmit: fn(async () => {}),
    onInputOpenChange: fn(),
  },
} satisfies Meta<typeof CommentScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

function exclamation(
  id: string,
  x: number,
  y: number,
  kind: ExclamationKindId,
  text: string | null = null,
  slideNumber = 1,
): Exclamation {
  return { id, slideNumber, position: { x, y }, kind, text, username: null, sentAt: 0 };
}

const KINDS: ExclamationKindId[] = ["wa", "naichau", "naruhodo", "omoshiroi", "kininaru", "atsui"];

// 入力欄への入力は fireEvent.change で送る。textarea に userEvent.type で打つと、DOM の値だけ変わって onChange が呼ばれない

// スライドの割合で指定した位置を押して、入力の枠を出す
async function openInputAt(canvasElement: HTMLElement, x: number, y: number) {
  const canvas = within(canvasElement);
  const slide = canvas.getByRole("img", { name: /スライド/ }).getBoundingClientRect();
  await fireEvent.click(canvas.getByRole("button", { name: "スライド" }), {
    clientX: slide.left + slide.width * x,
    clientY: slide.top + slide.height * y,
  });
  return canvas.findByRole("textbox", { name: "コメント" });
}

export const Empty: Story = {};

export const CurrentSlideWithPrevious: Story = {
  args: {
    slideNumber: 2,
    slideImageUrl,
    slides: THREE_SLIDES.slice(0, 2),
    presenterSlide: 2,
    hasSlideUpdate: false,
    exclamations: [
      exclamation("s2-1", 0.22, 0.41, "wa", "おおっ！", 2),
      exclamation("s2-2", 0.25, 0.49, "atsui", null, 2),
      exclamation("s2-3", 0.72, 0.35, "naruhodo", "わかりやすい", 2),
      exclamation("s2-4", 0.76, 0.39, "wa", null, 2),
      exclamation("s2-5", 0.7, 0.65, "naichau", null, 2),
    ],
    onViewingSlideChange: fn(),
    onReturnToLatest: fn(),
  },
};

export const PastSlideWithUpdate: Story = {
  args: {
    slideNumber: 2,
    slideImageUrl,
    slides: THREE_SLIDES,
    presenterSlide: 3,
    hasSlideUpdate: true,
    exclamations: [
      exclamation("p2-1", 0.3, 0.39, "naruhodo", "ここ大事", 2),
      exclamation("p2-2", 0.62, 0.54, "wa", "なるほど！", 2),
      exclamation("p2-3", 0.5, 0.45, "wa", "コメントコメント", 2),
      exclamation("p3-1", 0.4, 0.5, "atsui", null, 3),
    ],
    onViewingSlideChange: fn(),
    onReturnToLatest: fn(),
  },
  render: (args) => {
    function StatefulPastSlide() {
      const [viewingSlide, setViewingSlide] = useState(args.slideNumber);
      const [hasUpdate, setHasUpdate] = useState(args.hasSlideUpdate ?? true);
      const activeSlide =
        THREE_SLIDES.find((slide) => slide.slideNumber === viewingSlide) ?? THREE_SLIDES[1]!;
      return (
        <CommentScreen
          {...args}
          slideNumber={viewingSlide}
          slideImageUrl={activeSlide.imageUrl}
          hasSlideUpdate={hasUpdate}
          onViewingSlideChange={(next) => {
            setViewingSlide(next);
            if (next === args.presenterSlide) setHasUpdate(false);
            args.onViewingSlideChange?.(next);
          }}
          onReturnToLatest={() => {
            if (args.presenterSlide !== undefined && args.presenterSlide !== null) {
              setViewingSlide(args.presenterSlide);
            }
            setHasUpdate(false);
            args.onReturnToLatest?.();
          }}
        />
      );
    }
    return <StatefulPastSlide />;
  },
};

export const PastSlideWithoutUpdate: Story = {
  args: {
    slideNumber: 2,
    slideImageUrl,
    slides: THREE_SLIDES,
    presenterSlide: 3,
    hasSlideUpdate: false,
    exclamations: [exclamation("p2-1", 0.3, 0.39, "naruhodo", "ここ大事", 2)],
    onViewingSlideChange: fn(),
    onReturnToLatest: fn(),
  },
};

export const Composing: Story = {
  play: async ({ canvasElement }) => {
    await openInputAt(canvasElement, 0.827, 0.305);
  },
};

export const WithBubbles: Story = {
  args: {
    exclamations: [
      exclamation("a", 0.827, 0.305, "wa", "この視点はなかった！"),
      exclamation("b", 0.9, 0.79, "wa", "そんなに少ないんだ！もっとあると思った！"),
      exclamation("c", 0.4, 0.5, "naruhodo"),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first, second] = canvas.getAllByRole("button", { name: "ワァ！" });
    await userEvent.click(first!);
    await userEvent.hover(second!);
  },
};

export const Several: Story = {
  args: {
    exclamations: Array.from({ length: 12 }, (_, index) =>
      exclamation(
        String(index),
        0.1 + (index % 6) * 0.15,
        0.2 + Math.floor(index / 6) * 0.4,
        KINDS[index % KINDS.length]!,
        index % 2 === 0 ? `${index + 1} 件目のコメント` : null,
      ),
    ),
  },
};

export const Overlapping: Story = {
  args: {
    exclamations: Array.from({ length: 60 }, (_, index) =>
      exclamation(
        String(index),
        0.5 + ((index * 7) % 11) * 0.004,
        0.5 + ((index * 5) % 9) * 0.006,
        KINDS[index % KINDS.length]!,
        `${index + 1} 件目のコメント`,
      ),
    ),
  },
};

async function sendText(canvasElement: HTMLElement) {
  const input = await openInputAt(canvasElement, 0.5, 0.4);
  await fireEvent.change(input, { target: { value: "この視点はなかった！" } });
  await fireEvent.keyDown(input, { key: "Enter" });
}

export const Sending: Story = {
  args: { onSubmit: fn(() => new Promise<void>(() => {})) },
  play: async ({ canvasElement }) => {
    await sendText(canvasElement);
  },
};

export const Failed: Story = {
  args: { onSubmit: fn(() => Promise.reject(new Error("送信に失敗した"))) },
  play: async ({ canvasElement }) => {
    await sendText(canvasElement);
  },
};

export const OverLimit: Story = {
  play: async ({ canvasElement }) => {
    const input = await openInputAt(canvasElement, 0.5, 0.4);
    await fireEvent.change(input, {
      target: { value: "すごい長文お気持ちすごすご".repeat(8).slice(0, 103) },
    });
  },
};
