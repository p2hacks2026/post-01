import type { Exclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type ComponentProps } from "react";
import { fireEvent, fn, userEvent, within } from "storybook/test";
import { CommentScreen } from "./CommentScreen";
import slideImageUrl from "./slide-sample.svg";

const meta = {
  component: CommentScreen,
  parameters: { layout: "fullscreen" },
  args: {
    slideNumber: 1,
    slideImageUrl,
    exclamations: [],
    submission: "idle",
    onSubmit: fn(),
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
): Exclamation {
  return { id, slideNumber: 1, position: { x, y }, kind, text, username: null, sentAt: 0 };
}

const KINDS: ExclamationKindId[] = ["wa", "naichau", "naruhodo", "omoshiroi", "kininaru", "atsui"];

// 入力欄への入力は fireEvent.change で送る。textarea に userEvent.type で打つと、DOM の値だけ変わって onChange が呼ばれない

// スライドの割合で指定した位置を押して、入力の枠を出す
async function openInputAt(canvasElement: HTMLElement, x: number, y: number) {
  const canvas = within(canvasElement);
  const slide = canvas.getByRole("img", { name: /スライド/ }).getBoundingClientRect();
  fireEvent.click(canvas.getByRole("button", { name: "スライド" }), {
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

function SubmissionDemo(
  props: ComponentProps<typeof CommentScreen> & { result: "sending" | "failed" },
) {
  const { result, ...screenProps } = props;
  const [submission, setSubmission] = useState<"idle" | "sending" | "failed">("idle");
  return (
    <CommentScreen
      {...screenProps}
      submission={submission}
      onSubmit={(exclamation) => {
        screenProps.onSubmit(exclamation);
        setSubmission(result);
      }}
    />
  );
}

async function sendText(canvasElement: HTMLElement) {
  const input = await openInputAt(canvasElement, 0.5, 0.4);
  fireEvent.change(input, { target: { value: "この視点はなかった！" } });
  fireEvent.keyDown(input, { key: "Enter" });
}

export const Sending: Story = {
  render: (args) => <SubmissionDemo {...args} result="sending" />,
  play: async ({ canvasElement }) => {
    await sendText(canvasElement);
  },
};

export const Failed: Story = {
  render: (args) => <SubmissionDemo {...args} result="failed" />,
  play: async ({ canvasElement }) => {
    await sendText(canvasElement);
  },
};

export const OverLimit: Story = {
  play: async ({ canvasElement }) => {
    const input = await openInputAt(canvasElement, 0.5, 0.4);
    fireEvent.change(input, {
      target: { value: "すごい長文お気持ちすごすご".repeat(8).slice(0, 103) },
    });
  },
};
