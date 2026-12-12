import type { Exclamation } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";
import { NO_REACTIONS, reactionsFromList } from "./comment-reactions";
import { CommentScreen } from "./CommentScreen";
import slideImageUrl from "./slide-sample.svg";

const meta = {
  component: CommentScreen,
  parameters: { layout: "fullscreen" },
  args: {
    slideNumber: 1,
    slideImageUrl,
    exclamations: [],
    reactions: NO_REACTIONS,
    onReact: fn(),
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
): Exclamation {
  return { id, slideNumber: 1, position: { x, y }, kind, text, username: null, sentAt: 0 };
}

const KINDS: ExclamationKindId[] = ["wa", "atsui", "omoshiroi", "naruhodo", "naichau", "kininaru"];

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

// 見本の時刻は 10:20 から1分ずつ進める
const AT_10_20 = new Date(2026, 11, 12, 10, 20).getTime();

function comment(
  id: string,
  minutes: number,
  slideNumber: number,
  kind: ExclamationKindId,
  text: string | null,
  options: { username?: string; position?: { x: number; y: number } } = {},
): Exclamation {
  return {
    id,
    slideNumber,
    position: options.position ?? null,
    kind,
    text,
    username: options.username ?? null,
    sentAt: AT_10_20 + minutes * 60_000,
  };
}

const CONVERSATION = [
  comment("c1", 0, 1, "naruhodo", "コメントコメント", { username: "test1" }),
  comment("c2", 1, 1, "wa", "コメント", { username: "test2", position: { x: 0.2, y: 0.4 } }),
  comment("r1", 2, 2, "atsui", null, { position: { x: 0.3, y: 0.5 } }),
  comment("c3", 3, 2, "omoshiroi", "コメントコメントコメントコメントコメントコメント", {
    username: "test3",
  }),
  comment("c4", 4, 2, "kininaru", "コメントコメント", { username: "test1" }),
  comment("c5", 5, 2, "wa", "名前を入れていない人は「ゲスト」と出る"),
];

export const WithComments: Story = {
  args: { slideNumber: 2, exclamations: CONVERSATION },
};

export const ManyComments: Story = {
  args: {
    slideNumber: 3,
    exclamations: Array.from({ length: 40 }, (_, index) =>
      comment(
        `m${index}`,
        index,
        Math.floor(index / 8) + 1,
        KINDS[index % KINDS.length]!,
        `${index + 1} 件目のコメント`,
        { username: `user${index % 5}` },
      ),
    ),
  },
};

// 2秒ごとにコメントが届く。さかのぼると、いちばん下へ移動するボタンが出る
export const Streaming: Story = {
  args: { slideNumber: 1 },
  render: function Render(args) {
    const [exclamations, setExclamations] = useState<Exclamation[]>(CONVERSATION);
    useEffect(() => {
      const timer = setInterval(() => {
        setExclamations((current) => [
          ...current,
          comment(
            `s${current.length}`,
            current.length,
            2,
            KINDS[current.length % KINDS.length]!,
            `${current.length + 1} 件目のコメント`,
          ),
        ]);
      }, 2000);
      return () => clearInterval(timer);
    }, []);
    return <CommentScreen {...args} exclamations={exclamations} />;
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

// フレームの「コメントにリアクションを付ける」に合わせ、2件目の「！」を押して一覧を出す
export const WithReactions: Story = {
  args: {
    exclamations: [
      exclamation("a", 0.3, 0.3, "wa", "リアクションのないコメント"),
      exclamation("b", 0.5, 0.4, "omoshiroi", "自分が付けた種類のあるコメント"),
      exclamation("c", 0.7, 0.5, "naruhodo", "1種類だけ付いたコメント"),
    ],
    reactions: reactionsFromList({
      reactions: [
        { exclamationId: "b", counts: { omoshiroi: 4, atsui: 1 } },
        { exclamationId: "c", counts: { naruhodo: 2 } },
      ],
      myReactions: [{ exclamationId: "b", kinds: ["omoshiroi"] }],
    }),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const triggers = canvas.getAllByRole("button", { name: "リアクションを付ける" });
    const chips = within(canvas.getAllByRole("list", { name: "リアクションの件数" })[0]!);
    await expect(chips.getByRole("button", { name: /オモシロイ！/, pressed: true })).toBeVisible();

    // チップを押すと、自分が付けた種類は外し、付けていない種類は付ける
    await userEvent.click(chips.getByRole("button", { name: /オモシロイ！/, pressed: true }));
    await expect(args.onReact).toHaveBeenLastCalledWith("b", "omoshiroi", false);
    await userEvent.click(chips.getByRole("button", { name: /アツイ！/, pressed: false }));
    await expect(args.onReact).toHaveBeenLastCalledWith("b", "atsui", true);

    // 一覧で自分が付けた種類を選んでも変えず、一覧は閉じる
    await userEvent.click(triggers[1]!);
    const picker = await page.findByRole("dialog", { name: "リアクションの種類" });
    await userEvent.click(within(picker).getByRole("button", { name: "オモシロイ！" }));
    await expect(args.onReact).toHaveBeenCalledTimes(2);
    await expect(page.queryByRole("dialog", { name: "リアクションの種類" })).toBeNull();

    await userEvent.click(triggers[1]!);
    await page.findByRole("dialog", { name: "リアクションの種類" });
  },
};
