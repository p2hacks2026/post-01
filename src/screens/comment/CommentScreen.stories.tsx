import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState, type ComponentProps } from "react";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";
import { NO_REACTIONS, reactionsFromList } from "./comment-reactions";
import { CommentScreen } from "./CommentScreen";

import { SAMPLE_SLIDES } from "./story-slides";
import { returnToLatest, selectViewingSlide, type SlideFollowState } from "./slide-follow";

function InteractiveScreen(args: ComponentProps<typeof CommentScreen>) {
  const [state, setState] = useState<SlideFollowState>({
    presenterSlide: args.presenterSlide,
    viewingSlide: args.slideNumber,
    hasUpdate: args.hasSlideUpdate ?? false,
  });
  return (
    <CommentScreen
      {...args}
      slideNumber={state.viewingSlide ?? args.slideNumber}
      hasSlideUpdate={state.hasUpdate}
      onViewingSlideChange={(next) => {
        setState((prev) => selectViewingSlide(prev, next));
        args.onViewingSlideChange(next);
      }}
      onReturnToLatest={() => {
        setState(returnToLatest);
        args.onReturnToLatest();
      }}
    />
  );
}

const meta = {
  component: CommentScreen,
  render: (args) => (
    <InteractiveScreen
      key={`${args.slideNumber}-${args.presenterSlide}-${args.hasSlideUpdate}`}
      {...args}
    />
  ),
  parameters: { layout: "fullscreen" },
  args: {
    slideNumber: 1,
    slides: SAMPLE_SLIDES.slice(0, 1),
    presenterSlide: 1,
    onViewingSlideChange: fn(),
    onReturnToLatest: fn(),
    exclamations: [],
    reactions: NO_REACTIONS,
    onReact: fn(),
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

const KINDS: ExclamationKindId[] = EXCLAMATION_KINDS.map((kind) => kind.id);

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

const CONVERSATION: Exclamation[] = [
  comment("c1", 0, 1, "naruhodo", "コメントコメント", { username: "test1" }),
  comment("c2", 1, 1, "wa", "コメント", { username: "test2", position: { x: 0.2, y: 0.4 } }),
  comment("r1", 2, 2, "wa", null, { position: { x: 0.22, y: 0.42 } }),
  comment("r2", 2, 2, "atsui", null, { position: { x: 0.25, y: 0.5 } }),
  comment("r3", 2, 2, "naruhodo", null, { position: { x: 0.72, y: 0.36 } }),
  comment("r4", 2, 2, "wa", null, { position: { x: 0.76, y: 0.4 } }),
  comment("r5", 2, 2, "naichau", null, { position: { x: 0.7, y: 0.66 } }),
  comment("c3", 3, 2, "omoshiroi", "コメントコメントコメントコメントコメントコメント", {
    username: "test3",
  }),
  comment("c4", 4, 2, "kininaru", "コメントコメント", { username: "test1" }),
  comment("c5", 5, 2, "wa", "名前を入れていない人は「ゲスト」と出る"),
];

function slidePoint(canvasElement: HTMLElement, x: number, y: number) {
  const canvas = within(canvasElement);
  const number = canvas.getByRole("main").dataset.viewingSlide;
  const slide = canvas
    .getByRole("img", { name: `${number} 枚目のスライド` })
    .getBoundingClientRect();
  return {
    button: canvas.getByRole("button", { name: "スライド" }),
    clientX: slide.left + slide.width * x,
    clientY: slide.top + slide.height * y,
  };
}

export const Basic: Story = {
  args: {
    slideNumber: 2,
    slides: SAMPLE_SLIDES.slice(0, 2),
    presenterSlide: 2,
    exclamations: CONVERSATION,
  },
};

export const GhostOnSlide: Story = {
  args: {
    slideNumber: 2,
    slides: SAMPLE_SLIDES.slice(0, 2),
    presenterSlide: 2,
    exclamations: CONVERSATION,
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
    slideNumber: 2,
    slides: SAMPLE_SLIDES.slice(0, 2),
    presenterSlide: 2,
    exclamations: CONVERSATION,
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

export const ComposingAtsui: Story = {
  args: {
    slideNumber: 2,
    slides: SAMPLE_SLIDES.slice(0, 2),
    presenterSlide: 2,
    exclamations: CONVERSATION,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "アツイ！", pressed: false }));
    const input = canvas.getByRole("textbox", { name: "コメント" });
    await fireEvent.change(input, { target: { value: "熱い展開！" } });
    const point = slidePoint(canvasElement, 0.5, 0.5);
    await fireEvent.pointerMove(point.button, {
      clientX: point.clientX,
      clientY: point.clientY,
    });
  },
};

export const ComposingNaruhodo: Story = {
  args: {
    slideNumber: 2,
    slides: SAMPLE_SLIDES.slice(0, 2),
    presenterSlide: 2,
    exclamations: CONVERSATION,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "ナルホド！", pressed: false }));
    const input = canvas.getByRole("textbox", { name: "コメント" });
    await fireEvent.change(input, { target: { value: "なるほど分かりやすい！" } });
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
    await expect(canvasElement.querySelector('[style*="translate3d"]')).toBeNull();
  },
};

export const HoverExclamationHidesGhost: Story = {
  args: {
    slideNumber: 1,
    slides: SAMPLE_SLIDES.slice(0, 2),
    presenterSlide: 1,
    exclamations: [
      comment("h1", 0, 1, "wa", "この視点はなかった！", {
        username: "test1",
        position: { x: 0.35, y: 0.45 },
      }),
      comment("h2", 1, 1, "naruhodo", "ここ分かりやすい！", {
        username: "test2",
        position: { x: 0.72, y: 0.36 },
      }),
      comment("h3", 2, 1, "atsui", null, { position: { x: 0.55, y: 0.62 } }),
      comment("h4", 3, 2, "omoshiroi", "2枚目のコメント", {
        username: "test3",
        position: { x: 0.4, y: 0.5 },
      }),
    ],
  },
  play: async ({ canvasElement, args }) => {
    const user = userEvent.setup();
    const canvas = within(canvasElement);
    const slideStage = () =>
      within(canvas.getByRole("img", { name: "1 枚目のスライド" }).parentElement!);
    const preview = () => canvasElement.querySelector('[style*="translate3d"]');
    const centerOf = (element: HTMLElement) => {
      const rect = element.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    };

    // スライド上の何もない場所へポインタを動かすとカーソル追従プレビューが出る
    const emptyPoint = slidePoint(canvasElement, 0.2, 0.3);
    await user.pointer({
      target: emptyPoint.button,
      coords: { x: emptyPoint.clientX, y: emptyPoint.clientY },
    });
    await waitFor(() => expect(preview()).not.toBeNull());

    // 位置つきコメントの点へホバーするとプレビューが消え、吹き出しが見える
    const commentDot = slideStage().getByRole("button", { name: "ワァ！" });
    await user.pointer({ target: commentDot, coords: centerOf(commentDot) });
    await waitFor(() => expect(preview()).toBeNull());
    await expect(slideStage().getByText("この視点はなかった！")).toBeVisible();

    // 点から外れてスライド上の何もない場所へ戻るとプレビューが即座に再表示される
    await user.pointer({
      target: emptyPoint.button,
      coords: { x: emptyPoint.clientX, y: emptyPoint.clientY },
    });
    await waitFor(() => expect(preview()).not.toBeNull());

    // 文章なしリアクションの点へホバーしてもプレビューが消える
    const reactionDot = slideStage().getByRole("button", { name: "アツイ！" });
    await user.pointer({ target: reactionDot, coords: centerOf(reactionDot) });
    await waitFor(() => expect(preview()).toBeNull());

    // 点にホバーしたままスライドを切り替えるとホバー状態が解除されプレビューが再表示される
    await fireEvent.keyDown(window, { key: "ArrowDown" });
    await waitFor(() =>
      expect(canvas.getByRole("main")).toHaveAttribute("data-viewing-slide", "2"),
    );
    await waitFor(() => expect(preview()).not.toBeNull());

    // 1枚目へ戻って空きスペースをクリックしても既存の設置挙動は変わらない
    await fireEvent.keyDown(window, { key: "ArrowUp" });
    await waitFor(() =>
      expect(canvas.getByRole("main")).toHaveAttribute("data-viewing-slide", "1"),
    );
    await fireEvent.click(emptyPoint.button, {
      clientX: emptyPoint.clientX,
      clientY: emptyPoint.clientY,
    });
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenLastCalledWith({
        slideNumber: 1,
        position: { x: expect.closeTo(0.2, 1), y: expect.closeTo(0.3, 1) },
        kind: "wa",
      }),
    );

    // 最終表示は点ホバー中（吹き出し表示・プレビュー非表示）にして見た目を確認できるようにする
    const firstDot = slideStage().getByRole("button", { name: "ワァ！" });
    await user.pointer({ target: firstDot, coords: centerOf(firstDot) });
    await waitFor(() => expect(preview()).toBeNull());
    await expect(slideStage().getByText("この視点はなかった！")).toBeVisible();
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

export const WithComments: Story = {
  args: {
    slideNumber: 2,
    slides: SAMPLE_SLIDES.slice(0, 2),
    presenterSlide: 2,
    exclamations: CONVERSATION,
  },
};

const MANY_COMMENTS = Array.from({ length: 40 }, (_, index) =>
  comment(
    `m${index}`,
    index,
    Math.floor(index / 8) + 1,
    KINDS[index % KINDS.length]!,
    `${index + 1} 件目のコメント`,
    { username: `user${index % 5}` },
  ),
);

export const ManyComments: Story = {
  args: {
    slideNumber: 3,
    slides: SAMPLE_SLIDES,
    presenterSlide: 3,
    exclamations: MANY_COMMENTS,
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
  args: {
    slideNumber: 1,
    exclamations: MANY_COMMENTS,
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "コメント" });
    const scroller = canvasElement.querySelector<HTMLDivElement>("aside .overflow-y-auto")!;

    // コメント欄を上へさかのぼっておく
    scroller.scrollTop = 0;
    await fireEvent.scroll(scroller);
    await expect(scroller.scrollTop).toBe(0);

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

    // カーソルがスライド上にある状態で数字キー 2 を押しても種類切り替えのみ行い、その位置には置かない
    const secondPoint = slidePoint(canvasElement, 0.6, 0.5);
    await fireEvent.pointerMove(secondPoint.button, {
      clientX: secondPoint.clientX,
      clientY: secondPoint.clientY,
    });
    const submitCountBeforeDigit = (args.onSubmit as ReturnType<typeof fn>).mock.calls.length;
    await fireEvent.keyDown(window, { key: "2" });
    await expect(canvas.getByRole("button", { name: "アツイ！", pressed: true })).toBeVisible();
    await expect(args.onSubmit).toHaveBeenCalledTimes(submitCountBeforeDigit);

    // ← でワァに戻り、さらに ← で端から反対のキニナルへ移る
    await fireEvent.keyDown(window, { key: "ArrowLeft" });
    await fireEvent.keyDown(window, { key: "ArrowLeft" });
    await expect(canvas.getByRole("button", { name: "キニナル！" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // 入力欄外で文字キーを押すと入力欄へフォーカスが移る
    await fireEvent.keyDown(window, { key: "a" });
    await expect(input).toHaveFocus();

    // 文字を打つ → バーのアツイをマウス相当で押す（focusVisible: false）→ Enter で位置なしコメントが送られ、最下部へスクロールしフォーカスが戻る
    await fireEvent.change(input, { target: { value: "位置なしコメント" } });
    const atsuiButton = canvas.getByRole("button", { name: "アツイ！", pressed: false });
    atsuiButton.focus({ focusVisible: false } as FocusOptions);
    await fireEvent.click(atsuiButton);
    await fireEvent.keyDown(atsuiButton, { key: "Enter" });
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenLastCalledWith({
        kind: "atsui",
        text: "位置なしコメント",
      }),
    );
    await waitFor(() => expect(args.onOwnCommentSent).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(
        scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight,
      ).toBeLessThanOrEqual(2),
    );
    await expect(input).toHaveFocus();

    // キーボードでフォーカスを移したボタン（focusVisible: true）上の Enter はボタンに任せ、コメントを送らない
    await fireEvent.change(input, { target: { value: "キーボードフォーカス中" } });
    const omoshiroiButton = canvas.getByRole("button", { name: "オモシロイ！", pressed: false });
    omoshiroiButton.focus({ focusVisible: true } as FocusOptions);
    const submitCountBeforeKeyboardButton = (args.onSubmit as ReturnType<typeof fn>).mock.calls
      .length;
    await fireEvent.keyDown(omoshiroiButton, { key: "Enter" });
    await expect(args.onSubmit).toHaveBeenCalledTimes(submitCountBeforeKeyboardButton);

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
        kind: "atsui",
        text: "位置つきコメント",
      }),
    );
    await waitFor(() => expect(args.onOwnCommentSent).toHaveBeenCalledTimes(2));
    await expect(input).not.toHaveFocus();
    await expect(canvasElement.querySelector('[style*="translate3d"]')).not.toBeNull();
  },
};

const PAST_SLIDE_CONVERSATION: Exclamation[] = [
  ...CONVERSATION,
  comment("r6", 6, 3, "atsui", null, { position: { x: 0.4, y: 0.5 } }),
  comment("c6", 7, 2, "wa", "前のスライドへの位置つきコメント", {
    username: "自分の User Name",
    position: { x: 0.5, y: 0.45 },
  }),
];

export const CurrentSlideWithPrevious: Story = {
  args: {
    slideNumber: 2,
    slides: SAMPLE_SLIDES.slice(0, 2),
    presenterSlide: 2,
    hasSlideUpdate: false,
    exclamations: CONVERSATION,
    onViewingSlideChange: fn(),
    onReturnToLatest: fn(),
  },
  play: async ({ canvasElement }) => {
    const main = within(canvasElement).getByRole("main");
    const scroller = main.querySelector<HTMLElement>(".overflow-y-auto")!;
    const first = main.querySelector<HTMLElement>('[data-slide-number="1"]')!;
    const second = main.querySelector<HTMLElement>('[data-slide-number="2"]')!;
    const centered = (slide: HTMLElement) => {
      const { top, height } = slide.getBoundingClientRect();
      return (
        Math.abs(
          top + height / 2 - scroller.getBoundingClientRect().top - scroller.clientHeight / 2,
        ) <= 1
      );
    };
    await waitFor(() => expect(centered(second)).toBe(true));
    // コンポジターが先に位置を変え、その後に wheel と scrollend が届く場合も 1 枚進む。
    scroller.scrollTop -= 100;
    await fireEvent.wheel(scroller, { deltaY: -100 });
    await fireEvent.scroll(scroller);
    scroller.dispatchEvent(new Event("scrollend"));
    await waitFor(() => expect(centered(first)).toBe(true));
    await userEvent.click(within(main).getByRole("button", { name: "最新のスライドに戻る" }));
    await waitFor(() => expect(centered(second)).toBe(true));
  },
};

export const PastSlideWithUpdate: Story = {
  args: {
    slideNumber: 2,
    slides: SAMPLE_SLIDES,
    presenterSlide: 3,
    hasSlideUpdate: true,
    exclamations: PAST_SLIDE_CONVERSATION,
    onViewingSlideChange: fn(),
    onReturnToLatest: fn(),
  },
};

export const PastSlideWithoutUpdate: Story = {
  args: {
    slideNumber: 2,
    slides: SAMPLE_SLIDES,
    presenterSlide: 3,
    hasSlideUpdate: false,
    exclamations: PAST_SLIDE_CONVERSATION,
    onViewingSlideChange: fn(),
    onReturnToLatest: fn(),
  },
};

export const MidScroll: Story = {
  args: {
    slideNumber: 2,
    slides: SAMPLE_SLIDES,
    presenterSlide: 3,
    hasSlideUpdate: true,
    exclamations: PAST_SLIDE_CONVERSATION,
    onViewingSlideChange: fn(),
    onReturnToLatest: fn(),
  },
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const scroller = canvasElement.querySelector<HTMLDivElement>("main .overflow-y-auto");
    const firstSlide = canvasElement.querySelector<HTMLDivElement>('[data-slide-number="1"]');
    if (!scroller || !firstSlide) return;
    const secondSlide = canvasElement.querySelector<HTMLElement>('[data-slide-number="2"]');
    if (!secondSlide) return;
    const step = secondSlide.offsetTop - firstSlide.offsetTop;
    // 2 枚目と 3 枚目のちょうど中間位置で止め、スライドに暗幕が付いてこないことを確かめる
    scroller.scrollTop = Math.round(step * 1.45);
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
    await waitFor(() =>
      expect(page.queryByRole("dialog", { name: "リアクションの種類" })).toBeNull(),
    );

    await userEvent.click(triggers[1]!);
    await page.findByRole("dialog", { name: "リアクションの種類" });
  },
};
