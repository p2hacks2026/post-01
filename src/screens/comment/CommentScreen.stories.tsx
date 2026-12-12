import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";
import { CommentScreen } from "./CommentScreen";
import slideImageUrl from "./slide-sample.svg";

const meta = {
  component: CommentScreen,
  parameters: { layout: "fullscreen" },
  args: {
    slideNumber: 1,
    slideImageUrl,
    exclamations: [],
    onSubmit: fn(async () => {}),
    onInputOpenChange: fn(),
    onOwnCommentSent: fn(),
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
): Exclamation {
  return { id, slideNumber: 1, position: { x, y }, kind, text, username: null, sentAt: 0 };
}

const SAMPLE_DOTS: Exclamation[] = [
  exclamation("d1", 0.22, 0.42, "wa"),
  exclamation("d2", 0.25, 0.5, "atsui"),
  exclamation("d3", 0.72, 0.36, "naruhodo"),
  exclamation("d4", 0.76, 0.4, "wa"),
  exclamation("d5", 0.7, 0.66, "naichau"),
];

const KINDS: ExclamationKindId[] = EXCLAMATION_KINDS.map((kind) => kind.id);

function slidePoint(canvasElement: HTMLElement, x: number, y: number) {
  const canvas = within(canvasElement);
  const slide = canvas.getByRole("img", { name: /スライド/ }).getBoundingClientRect();
  return {
    button: canvas.getByRole("button", { name: "スライド" }),
    clientX: slide.left + slide.width * x,
    clientY: slide.top + slide.height * y,
  };
}

export const Basic: Story = {
  args: {
    exclamations: SAMPLE_DOTS,
  },
};

export const GhostOnSlide: Story = {
  args: {
    exclamations: SAMPLE_DOTS,
  },
  play: async ({ canvasElement }) => {
    const point = slidePoint(canvasElement, 0.5, 0.5);
    await fireEvent.pointerMove(point.button, {
      clientX: point.clientX,
      clientY: point.clientY,
    });
  },
};

export const ComposingWithCursorPreview: Story = {
  args: {
    exclamations: SAMPLE_DOTS,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "コメント" });
    await fireEvent.change(input, { target: { value: "コメントコメント" } });
    const point = slidePoint(canvasElement, 0.5, 0.5);
    await fireEvent.pointerMove(point.button, {
      clientX: point.clientX,
      clientY: point.clientY,
    });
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

export const Sending: Story = {
  args: { onSubmit: fn(() => new Promise<void>(() => {})) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "コメント" });
    await fireEvent.change(input, { target: { value: "この視点はなかった！" } });
    await fireEvent.keyDown(input, { key: "Enter" });
  },
};

export const Failed: Story = {
  args: { onSubmit: fn(() => Promise.reject(new Error("送信に失敗した"))) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "コメント" });
    await fireEvent.change(input, { target: { value: "この視点はなかった！" } });
    await fireEvent.keyDown(input, { key: "Enter" });
  },
};

export const KeyboardAndSlideActions: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "コメント" });

    // 空の状態でスライドを押すとリアクションを置く
    const firstPoint = slidePoint(canvasElement, 0.3, 0.4);
    await fireEvent.click(firstPoint.button, {
      clientX: firstPoint.clientX,
      clientY: firstPoint.clientY,
    });
    await expect(args.onSubmit).toHaveBeenLastCalledWith({
      slideNumber: 1,
      position: { x: expect.closeTo(0.3, 1), y: expect.closeTo(0.4, 1) },
      kind: "wa",
    });

    // カーソルがスライド上にある状態で数字キー 2 を押すと、アツイを選んでその位置に置く
    const secondPoint = slidePoint(canvasElement, 0.6, 0.5);
    await fireEvent.pointerMove(secondPoint.button, {
      clientX: secondPoint.clientX,
      clientY: secondPoint.clientY,
    });
    await fireEvent.keyDown(window, { key: "2" });
    await expect(args.onSubmit).toHaveBeenLastCalledWith({
      slideNumber: 1,
      position: { x: expect.closeTo(0.6, 1), y: expect.closeTo(0.5, 1) },
      kind: "atsui",
    });

    // ← でワァに戻り、さらに ← で端から反対のキニナルへ移る
    await fireEvent.keyDown(window, { key: "ArrowLeft" });
    await fireEvent.keyDown(window, { key: "ArrowLeft" });
    await expect(canvas.getByRole("button", { name: "キニナル！" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // 入力欄外で文字キーを押しても自動フォーカスしない
    await fireEvent.keyDown(window, { key: "a" });
    await expect(input).not.toHaveFocus();

    // 入力欄をクリックして文字を入れ、Enter で slideNumber なしの位置なしコメントを送り、フォーカスが残る
    await userEvent.click(input);
    await expect(input).toHaveFocus();
    await fireEvent.change(input, { target: { value: "位置なしコメント" } });
    await fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenLastCalledWith({
        kind: "kininaru",
        text: "位置なしコメント",
      }),
    );
    await waitFor(() => expect(args.onOwnCommentSent).toHaveBeenCalledTimes(1));
    await expect(input).toHaveFocus();

    // 入力欄に文字がある状態でスライドを押すと位置つきコメントを置き、入力が空になってもカーソル上のゴーストは残る
    await fireEvent.change(input, { target: { value: "位置つきコメント" } });
    await fireEvent.click(secondPoint.button, {
      clientX: secondPoint.clientX,
      clientY: secondPoint.clientY,
    });
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenLastCalledWith({
        slideNumber: 1,
        position: { x: expect.closeTo(0.6, 1), y: expect.closeTo(0.5, 1) },
        kind: "kininaru",
        text: "位置つきコメント",
      }),
    );
    await waitFor(() => expect(args.onOwnCommentSent).toHaveBeenCalledTimes(2));
    await expect(input).not.toHaveFocus();
    await expect(canvasElement.querySelector('[style*="translate3d"]')).not.toBeNull();
  },
};
