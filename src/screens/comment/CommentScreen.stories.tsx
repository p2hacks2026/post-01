import { hasPosition, type Exclamation } from "@shared/exclamation";
import { getExclamationKind, type ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { CommentRowHighlight } from "./CommentRowHighlight";
import { CommentScreen } from "./CommentScreen";
import slideImageUrl from "./slide-sample.svg";
import { type ArrivedExclamation, useExclamationBubbles } from "./useExclamationBubbles";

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
  overrides: Partial<Exclamation> = {},
): Exclamation {
  return {
    id,
    slideNumber: 1,
    position: { x, y },
    kind,
    text,
    username: null,
    sentAt: 0,
    ...overrides,
  };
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

const WITH_BUBBLES_FIRST = exclamation("a", 0.827, 0.305, "wa", "この視点はなかった！");
const WITH_BUBBLES_SECOND = exclamation(
  "b",
  0.9,
  0.79,
  "wa",
  "そんなに少ないんだ！もっとあると思った！",
);

function WithBubblesHarness() {
  const [arrivedExclamations] = useState<readonly ArrivedExclamation[]>(() => [
    { exclamation: WITH_BUBBLES_FIRST, arrivedAt: performance.now() },
  ]);
  return (
    <CommentScreen
      slideNumber={1}
      slideImageUrl={slideImageUrl}
      exclamations={[
        WITH_BUBBLES_FIRST,
        WITH_BUBBLES_SECOND,
        exclamation("c", 0.4, 0.5, "naruhodo"),
      ]}
      arrivedExclamations={arrivedExclamations}
      onSubmit={fn(async () => {})}
      onInputOpenChange={fn()}
    />
  );
}

export const WithBubbles: Story = {
  render: () => <WithBubblesHarness />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [, second] = canvas
      .getAllByRole("button", { name: "ワァ！" })
      .filter((button) => !button.hasAttribute("aria-pressed"));
    await userEvent.hover(second!);
    await expect(await canvas.findByText("この視点はなかった！")).toBeVisible();
    await expect(await canvas.findByText("そんなに少ないんだ！もっとあると思った！")).toBeVisible();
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

const JUST_PLACED_OWN = exclamation("own-new", 0.34, 0.38, "wa", "この構成めっちゃわかりやすい！", {
  username: "自分",
});
const JUST_PLACED_OTHER = exclamation(
  "other-new",
  0.72,
  0.62,
  "naruhodo",
  "たしかにその比較は大事！",
  { username: "ほかの人" },
);
const JUST_PLACED_OTHER_SLIDE = exclamation(
  "other-slide",
  0.5,
  0.5,
  "atsui",
  "別スライドのコメント",
  { slideNumber: 2, username: "別スライド" },
);

function JustPlacedAutoBubbleHarness() {
  const [arrivedExclamations] = useState<readonly ArrivedExclamation[]>(() => {
    const now = performance.now();
    return [
      { exclamation: JUST_PLACED_OWN, arrivedAt: now },
      { exclamation: JUST_PLACED_OTHER, arrivedAt: now },
      { exclamation: JUST_PLACED_OTHER_SLIDE, arrivedAt: now },
    ];
  });

  return (
    <CommentScreen
      slideNumber={1}
      slideImageUrl={slideImageUrl}
      exclamations={[
        exclamation("existing", 0.22, 0.65, "atsui", "前からあるコメント"),
        JUST_PLACED_OWN,
        JUST_PLACED_OTHER,
      ]}
      arrivedExclamations={arrivedExclamations}
      onSubmit={fn(async () => {})}
      onInputOpenChange={fn()}
    />
  );
}

// 置かれた直後（3秒表示）: 自分とほかの人の位置つきコメントが自動で吹き出し表示され、既存コメントと別スライド分は出ない
export const JustPlacedAutoBubble: Story = {
  render: () => <JustPlacedAutoBubbleHarness />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("この構成めっちゃわかりやすい！")).toBeVisible();
    await expect(await canvas.findByText("たしかにその比較は大事！")).toBeVisible();
    await expect(canvas.queryByText("前からあるコメント")).not.toBeInTheDocument();
  },
};

type PreviewComment = {
  exclamation: Exclamation;
  timeLabel: string;
  reactions: { kind: ExclamationKindId; count: number; mine?: boolean }[];
};

const HIGHLIGHT_PREVIEW_COMMENTS: readonly PreviewComment[] = [
  {
    exclamation: exclamation("c1", 0.51, 0.41, "naruhodo", "図の色分けがとても見やすい", {
      username: "test1",
    }),
    timeLabel: "10:23",
    reactions: [],
  },
  {
    exclamation: exclamation("c2", 0.55, 0.45, "wa", "この比較わかりやすい！", {
      username: "test2",
    }),
    timeLabel: "10:23",
    reactions: [{ kind: "wa", count: 3 }],
  },
  {
    exclamation: {
      id: "c3",
      slideNumber: 1,
      position: null,
      kind: "omoshiroi",
      text: "位置なしのコメントはホバーしても強調されない",
      username: "test3",
      sentAt: 0,
    },
    timeLabel: "10:23",
    reactions: [
      { kind: "omoshiroi", count: 4, mine: true },
      { kind: "atsui", count: 1 },
    ],
  },
  {
    exclamation: exclamation("c4", 0.69, 0.64, "wa", "この視点はなかった！", {
      username: "test4",
    }),
    timeLabel: "10:23",
    reactions: [{ kind: "naruhodo", count: 2 }],
  },
];

const HIGHLIGHT_PREVIEW_EXCLAMATIONS: Exclamation[] = [
  exclamation("r1", 0.24, 0.45, "wa"),
  exclamation("r2", 0.27, 0.52, "atsui"),
  ...HIGHLIGHT_PREVIEW_COMMENTS.map((item) => item.exclamation),
];

// #320 のコメント欄パネルがマージされる前に、スライド上の点とコメント欄行の相互強調を確認するためのプレビュー枠
function HighlightPreviewHarness() {
  const bubbles = useExclamationBubbles(1);

  return (
    <div className="flex min-h-dvh bg-dark-bg">
      <div className="min-w-0 flex-1">
        <CommentScreen
          slideNumber={1}
          slideImageUrl={slideImageUrl}
          exclamations={HIGHLIGHT_PREVIEW_EXCLAMATIONS}
          bubbles={bubbles}
          onSubmit={fn(async () => {})}
          onInputOpenChange={fn()}
        />
      </div>
      <aside
        aria-label="コメント欄"
        className="my-6 mr-6 flex w-[368px] shrink-0 flex-col gap-3 rounded-xl bg-dark-surface px-4 pt-3.5 pb-3 text-dark-text"
      >
        <h2 className="text-sm font-bold">コメント</h2>
        <div className="flex flex-1 flex-col justify-end gap-3.5">
          <div className="flex items-center gap-2 text-xs text-light-text-placeholder">
            <span className="h-px flex-1 bg-dark-border" />
            <span>スライド 1</span>
            <span className="h-px flex-1 bg-dark-border" />
          </div>
          {HIGHLIGHT_PREVIEW_COMMENTS.map(({ exclamation: item, timeLabel, reactions }) => {
            const positioned = hasPosition(item);
            return (
              <CommentRowHighlight
                key={item.id}
                positioned={positioned}
                highlighted={bubbles.isCommentHighlighted(item.id)}
                onHoverChange={(hovered) => bubbles.setCommentHovered(item.id, hovered)}
              >
                <div className="flex items-start gap-2">
                  <img
                    src={EXCLAMATION_KIND_ICONS[item.kind]}
                    alt=""
                    className="size-8 shrink-0 rounded-[5px]"
                    style={{ backgroundColor: getExclamationKind(item.kind).color }}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1 font-bold">
                        <span className="text-[10px] leading-tight text-light-text-placeholder">
                          {item.username ?? "ゲスト"}
                        </span>
                        <span className="text-[8px] leading-2.5 text-dark-text-muted">
                          {timeLabel}
                        </span>
                      </div>
                      <p className="text-sm leading-[1.4] wrap-anywhere text-dark-text">
                        {item.text}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {reactions.map((reaction) => (
                        <span
                          key={reaction.kind}
                          className={`flex items-center gap-1 rounded-[6px] bg-base-bg py-[3px] pr-1.5 pl-[3px] text-xs text-dark-text ${
                            reaction.mine ? "border-[1.5px] border-dark-text" : ""
                          }`}
                        >
                          <img
                            src={EXCLAMATION_KIND_ICONS[reaction.kind]}
                            alt=""
                            className="size-5 rounded-[3px]"
                            style={{ backgroundColor: getExclamationKind(reaction.kind).color }}
                          />
                          <span>{reaction.count}</span>
                        </span>
                      ))}
                      <span className="rounded-[6px] border-[1.5px] border-light-border px-[4.5px] py-1 text-sm leading-none font-bold text-light-border opacity-60">
                        ！
                      </span>
                    </div>
                  </div>
                </div>
              </CommentRowHighlight>
            );
          })}
        </div>
      </aside>
    </div>
  );
}

// 点ホバー静止＋強調: スライド上の点に 0.2 秒カーソルを止めると文章が出て、点（拡大＋白縁）とコメント欄の行が同時に強調される
export const DotHoverDwellHighlight: Story = {
  render: () => <HighlightPreviewHarness />,
  play: async ({ canvas }) => {
    const main = within(canvas.getByRole("main"));
    const panel = within(canvas.getByRole("complementary", { name: "コメント欄" }));
    const waDots = main
      .getAllByRole("button", { name: "ワァ！" })
      .filter((button) => !button.hasAttribute("aria-pressed"));
    const targetDot = waDots.at(-1)!;

    await userEvent.hover(targetDot);
    await expect(await main.findByText("この視点はなかった！")).toBeVisible();
    await expect(targetDot).toHaveAttribute("data-highlighted", "true");
    const commentRow = panel.getByText("この視点はなかった！").closest("[data-highlighted]");
    await expect(commentRow).toHaveAttribute("data-highlighted", "true");
  },
};

// コメント欄ホバー連動強調: コメント欄の位置つきコメントにカーソルを乗せると、コメント行に背景が付きスライド上の点も強調される
export const CommentPanelHoverHighlight: Story = {
  render: () => <HighlightPreviewHarness />,
  play: async ({ canvas }) => {
    const main = within(canvas.getByRole("main"));
    const panel = within(canvas.getByRole("complementary", { name: "コメント欄" }));
    const targetComment = panel.getByText("この視点はなかった！");

    await userEvent.hover(targetComment);
    const commentRow = targetComment.closest("[data-highlighted]");
    await expect(commentRow).toHaveAttribute("data-highlighted", "true");

    const waDots = main
      .getAllByRole("button", { name: "ワァ！" })
      .filter((button) => !button.hasAttribute("aria-pressed"));
    const targetDot = waDots.at(-1)!;
    await expect(targetDot).toHaveAttribute("data-highlighted", "true");
    await expect(main.queryByText("この視点はなかった！")).not.toBeInTheDocument();
  },
};
