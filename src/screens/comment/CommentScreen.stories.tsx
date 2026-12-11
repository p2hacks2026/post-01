import type { Exclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";
import { CommentScreen } from "./CommentScreen";
import slideImageUrl from "./slide-sample.svg";

const meta = {
  component: CommentScreen,
  parameters: { layout: "fullscreen" },
  args: {
    view: "presenting",
    slideNumber: 1,
    slideImageUrl,
    exclamations: [],
    onSubmit: fn(async () => {}),
    onInputOpenChange: fn(),
  },
} satisfies Meta<typeof CommentScreen>;

export default meta;

// props が view で分かれるので、meta の args から必須の args を求めず、どの story も args を省けるようにする
type Story = StoryObj<typeof CommentScreen>;

function exclamation(
  id: string,
  x: number,
  y: number,
  kind: ExclamationKindId,
  text: string | null = null,
): Exclamation {
  return { id, slideNumber: 1, position: { x, y }, kind, text, username: null, sentAt: 0 };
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

const readOnlyExclamations = [
  exclamation("a", 0.827, 0.305, "wa", "この視点はなかった！"),
  exclamation("b", 0.4, 0.7, "wa"),
  exclamation("c", 0.2, 0.3, "naruhodo", "なるほど"),
];

// 発表者が12枚目まで出した発表を、閲覧専用の表示で見返している
const readOnlyArgs = {
  view: "read-only",
  lastSlideNumber: 12,
  exclamations: readOnlyExclamations,
  onSwitchSlide: fn(),
} as const;

export const ReadOnlyFirst: Story = {
  args: { ...readOnlyArgs, slideNumber: 1, nextSlideImageUrl: slideImageUrl },
};

export const ReadOnlyWithBubble: Story = {
  args: {
    ...readOnlyArgs,
    slideNumber: 4,
    nextSlideImageUrl: slideImageUrl,
    exclamations: readOnlyExclamations.map((item) => ({ ...item, slideNumber: 4 })),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first] = canvas.getAllByRole("button", { name: "ワァ！" });
    await userEvent.click(first!);
  },
};

export const ReadOnlyLast: Story = {
  args: {
    ...readOnlyArgs,
    slideNumber: 12,
    nextSlideImageUrl: null,
    exclamations: readOnlyExclamations.map((item) => ({ ...item, slideNumber: 12 })),
  },
};

// 閲覧専用の表示は ←、→、Space だけで切り替え、フォーカスのあるボタンは Enter で押せる
export const ReadOnlySlideKeys: Story = {
  args: {
    ...readOnlyArgs,
    slideNumber: 4,
    nextSlideImageUrl: slideImageUrl,
    exclamations: readOnlyExclamations.map((item) => ({ ...item, slideNumber: 4 })),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { onSwitchSlide } = readOnlyArgs;
    canvas.getByRole("button", { name: "次のスライド" }).focus();
    await userEvent.keyboard("{Enter}");
    await expect(onSwitchSlide).toHaveBeenLastCalledWith("next");
    canvas.getByRole("button", { name: "前のスライド" }).focus();
    await userEvent.keyboard("{Enter}");
    await expect(onSwitchSlide).toHaveBeenLastCalledWith("previous");
    await userEvent.keyboard("[Space]");
    await expect(onSwitchSlide).toHaveBeenLastCalledWith("next");
    await expect(onSwitchSlide).toHaveBeenCalledTimes(3);
    await userEvent.keyboard("{ArrowDown}{ArrowUp}{PageDown}{PageUp}{Home}{End}");
    await expect(onSwitchSlide).toHaveBeenCalledTimes(3);
    await userEvent.keyboard("{ArrowLeft}");
    await expect(onSwitchSlide).toHaveBeenLastCalledWith("previous");
    await userEvent.keyboard("{ArrowRight}");
    await expect(onSwitchSlide).toHaveBeenLastCalledWith("next");
    await expect(onSwitchSlide).toHaveBeenCalledTimes(5);

    const [first] = canvas.getAllByRole("button", { name: "ワァ！" });
    first!.focus();
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByText("この視点はなかった！")).toBeVisible();
    await expect(onSwitchSlide).toHaveBeenCalledTimes(5);
  },
};
