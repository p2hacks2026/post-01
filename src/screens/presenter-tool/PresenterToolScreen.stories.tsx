import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { useMemo, useState } from "react";
import { expect, fn, spyOn, waitFor, within } from "storybook/test";
import { useNotice, usePersistentNotice } from "../../components/Notice";
import { slideNumberAfter } from "../../features/display-window/slide-keys";
import { wholeTextWords } from "../../features/exclamation/stories/whole-text-words";
import { countWords } from "../../features/exclamation/word-cloud";
import { WordCloud } from "../../features/exclamation/WordCloud";
import { ConnectionLostNotice } from "../../features/sync/ConnectionLostNotice";
import { PresenterToolScreen, type PresenterToolScreenProps } from "./PresenterToolScreen";
import { type TextlessExclamationGroup, textlessExclamationGroups } from "./recent-exclamations";
import type { RecentExclamation } from "./RecentExclamations";
import currentImageUrl from "./stories/current-slide.webp";
import nextImageUrl from "./stories/next-slide.webp";

const script =
  '例えば、小さくなる日本で日本の高齢者率は上がり続け、人口に占める割合は3割近くなっていますほかにも昨年の死亡者数のうち8割が高齢者だったり、65歳以上の約五人に一人が認知症になるという推計が出るなど、\n大切な人と突然話せなくなる"もしも"は、誰にでも訪れうる問題になっています';

const longScript = [
  "まず最初に、このプロジェクトを始めたきっかけからお話しします。発表の場で聴衆の反応が分からないまま話し続けると、どの説明が伝わっていて、どこで疑問が生まれているのかがつかみにくくなります。",
  "そこで私たちは、聴衆がスライドの気になった箇所にその場で「！」と短いコメントを送れる仕組みを作りました。発表者は手元の画面で新着の反応と注目の言葉を追いながら、話す速さや補足の量をその場で調整できます。",
  "次のスライドでは、実際の画面の流れを順にお見せします。準備画面で PDF を取り込んでスライドごとの台本を書くと、発表中には現在のスライド、次のスライド、台本、経過時間、そして聴衆の反応が一つの画面に並びます。",
  "発表が終わったあとも、どのスライドのどの位置にどんな反応が集まったかを一覧で振り返ることができます。最後に、今後の改善として考えているポイントとデモのまとめをお話しします。",
].join("\n\n");

const slides = Array.from({ length: 16 }, (_, index) => ({
  imageUrl: index % 2 === 1 ? currentImageUrl : nextImageUrl,
  script: index === 3 ? script : `スライド ${index + 1} の台本です。`,
}));

const recent: RecentExclamation[] = [
  {
    id: "3",
    slideNumber: 4,
    kind: "wa",
    username: "びっくりくん",
    presentationTime: "0:12",
    text: "プロセの完成度ではない",
    reactionCounts: { wa: 5, omoshiroi: 2 },
  },
  {
    id: "2",
    slideNumber: 4,
    kind: "wa",
    username: "お兄さん",
    presentationTime: "0:12",
    text: "ガチで何を言っているの？？？",
    reactionCounts: {},
  },
  {
    id: "1",
    slideNumber: 3,
    kind: "naruhodo",
    username: "おじさん",
    presentationTime: "0:10",
    text: "可愛くなれて嬉しいナ😍",
    reactionCounts: { naruhodo: 3 },
  },
];

// Figma 717:10710 の横レーンと同じ並び
const defaultTextless: TextlessExclamationGroup[] = [
  { id: "t-kininaru", kind: "kininaru", count: 3 },
  { id: "t-omoshiroi", kind: "omoshiroi", count: 1 },
  { id: "t-wa", kind: "wa", count: 2 },
  { id: "t-naruhodo", kind: "naruhodo", count: 1 },
];

function cloudWordsFrom(entries: readonly [string, number, ExclamationKindId][]) {
  const exclamations = entries.flatMap(([text, count, kind], textIndex) =>
    Array.from({ length: count }, (_, i) => ({
      id: `${textIndex}-${i}`,
      slideNumber: (i % 4) + 1,
      position: { x: 0.5, y: 0.5 },
      kind,
      text,
      username: null,
      sentAt: textIndex * 100 + i,
    })),
  );
  return countWords(exclamations, wholeTextWords(exclamations));
}

// デザインのフレームの言葉を、件数の差が大きさに出るように数える
const cloudWords = cloudWordsFrom([
  ["おじかわいい", 12, "wa"],
  ["完成度高い", 5, "naruhodo"],
  ["おじ変身", 5, "atsui"],
  ["なぜおじさん", 2, "kininaru"],
  ["おもしろい", 1, "omoshiroi"],
]);

// 幅 1280px で下の行が 240px より低いと、1語落ちる組
const tightWords = cloudWordsFrom([
  ["完成度高い", 5, "naruhodo"],
  ["おじかわいい", 4, "wa"],
  ["使ってみたい", 3, "atsui"],
  ["なぜおじさん", 2, "kininaru"],
  ["おじ変身", 1, "omoshiroi"],
]);
const tightCloud = <WordCloud words={tightWords} variant="presenterTool" />;

async function expectAllTightWords(canvasElement: HTMLElement) {
  const cloud = within(canvasElement).getByRole("region", { name: "みんなの注目！" });
  await waitFor(() => expect(cloud.querySelectorAll("text")).toHaveLength(tightWords.length), {
    timeout: 3000,
  });
}

// 合成のイベントでは Chrome がフォーカスの移し方を見分けないので、:focus-visible を指定して移す
function moveFocus(element: HTMLElement, by: "tab" | "mouse") {
  element.blur();
  element.focus({ focusVisible: by === "tab" });
}

function InteractiveScreen(props: PresenterToolScreenProps) {
  const [currentSlide, setCurrentSlide] = useState(props.currentSlide);
  const [elapsedTime, setElapsedTime] = useState(props.elapsedTime);
  return (
    <PresenterToolScreen
      {...props}
      currentSlide={currentSlide}
      elapsedTime={elapsedTime}
      onSwitchSlide={(step) => {
        props.onSwitchSlide(step);
        setCurrentSlide(slideNumberAfter(step, currentSlide, props.slides.length) ?? currentSlide);
      }}
      onStartTimer={() => {
        props.onStartTimer();
        setElapsedTime("0:00");
      }}
      onResetTimer={() => {
        props.onResetTimer();
        setElapsedTime(null);
      }}
    />
  );
}

const viewport = (width: number, height: number) => ({
  name: `${width}×${height}`,
  styles: { width: `${width}px`, height: `${height}px` },
});

// 文字の幅と折り返しは、書体を読み込んでから測る
const loadFont = () =>
  document.fonts.load('700 26px "Noto Sans JP"', "発表計測スタート0123456789:");

function lineCount(element: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getClientRects().length;
}

const meta = {
  component: PresenterToolScreen,
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: {
        smallestTarget: viewport(1280, 640),
        tallerTarget: viewport(1280, 800),
        belowTarget: viewport(1279, 639),
      },
    },
  },
  args: {
    slides,
    currentSlide: 4,
    exclamations: recent,
    textlessExclamations: defaultTextless,
    exclamationsLoading: false,
    elapsedTime: "0:12",
    joinUrl: "https://example.com/join/123456",
    wordCloud: <WordCloud words={cloudWords} variant="presenterTool" />,
    ending: false,
    onSwitchSlide: fn(),
    onOpenDisplay: fn(),
    onCopyJoinLinkFailed: fn(),
    onStartTimer: fn(),
    onResetTimer: fn(),
    onPrepare: fn(),
    onEnd: fn(),
  },
  render: (args) => (
    <InteractiveScreen key={`${args.currentSlide}/${args.elapsedTime}`} {...args} />
  ),
} satisfies Meta<typeof PresenterToolScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = {};

export const BeforeStart: Story = {
  args: { elapsedTime: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "発表計測スタート" })).toBeVisible();
    await expect(canvas.queryByRole("timer")).not.toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "参加リンクをコピー" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "終了" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "発表メニュー" })).toBeVisible();
  },
};

export const TimerNotLoaded: Story = { args: { elapsedTime: undefined } };

export const LastSlide: Story = {
  args: { currentSlide: slides.length, exclamations: [], textlessExclamations: [] },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText("最後のスライドです")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "次のスライド" })).toBeDisabled();
    const end = canvas.getByRole("button", { name: "終了" });
    end.focus();
    await userEvent.keyboard("{ArrowRight}{ArrowDown}[Space]{PageDown}{End}");
    end.blur();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(canvas.getByRole("button", { name: "次のスライドへ進む" }));
    await expect(args.onSwitchSlide).toHaveBeenCalledTimes(7);
    await expect(
      canvas.getByRole("img", { name: `現在のスライド ${slides.length}` }),
    ).toBeVisible();
    await expect(canvas.queryByRole("alertdialog")).not.toBeInTheDocument();
  },
};

export const NoExclamations: Story = {
  args: {
    exclamations: [],
    textlessExclamations: [],
    wordCloud: (
      <WordCloud words={[]} variant="presenterTool" emptyText="コメントはまだありません" />
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("「！」はまだありません")).toBeVisible();
    await expect(canvas.getByText("コメントはまだありません")).toBeVisible();
    await expect(canvas.queryByLabelText("文章のない「！」の新着")).not.toBeInTheDocument();
  },
};

export const TextlessOnly: Story = {
  args: {
    exclamations: [],
    textlessExclamations: defaultTextless,
    wordCloud: (
      <WordCloud words={[]} variant="presenterTool" emptyText="コメントはまだありません" />
    ),
  },
  play: async ({ canvas }) => {
    const recentCard = within(canvas.getByRole("region", { name: "みんなの新着！" }));
    const lane = recentCard.getByLabelText("文章のない「！」の新着");
    await expect(lane).toBeVisible();
    await expect(within(lane).getByText("キニナル！")).toBeVisible();
    await expect(within(lane).getByText("×3")).toBeVisible();
    await expect(within(lane).getByText("×2")).toBeVisible();
    await expect(recentCard.getByText("「！」はまだありません")).toBeVisible();
  },
};

export const LoadingExclamations: Story = {
  args: {
    exclamations: [],
    textlessExclamations: [],
    exclamationsLoading: true,
    elapsedTime: undefined,
    wordCloud: (
      <WordCloud words={[]} variant="presenterTool" emptyText="コメントはまだありません" loading />
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("「！」はまだありません")).not.toBeInTheDocument();
    await expect(canvas.queryByText("コメントはまだありません")).not.toBeInTheDocument();
    await expect(canvas.queryByLabelText("文章のない「！」の新着")).not.toBeInTheDocument();
    const recentRegion = canvas.getByRole("region", { name: "みんなの新着！" });
    const cloudRegion = canvas.getByRole("region", { name: "みんなの注目！" });
    await expect(recentRegion).toHaveAttribute("aria-busy", "true");
    await expect(cloudRegion).toHaveAttribute("aria-busy", "true");
    await expect(within(recentRegion).getByRole("status")).toBeVisible();
    await expect(within(cloudRegion).getByRole("status")).toBeVisible();
  },
};

export const Ending: Story = {
  args: { ending: true },
  play: async ({ canvas, canvasElement }) => {
    const end = canvas.getByRole("button", { name: "終了中" });
    await expect(end).toBeDisabled();
    await expect(end).toHaveAttribute("aria-busy", "true");
    await expect(getComputedStyle(end).opacity).toBe("0.7");
    await expect(
      within(canvasElement.ownerDocument.body).queryByRole("alertdialog"),
    ).not.toBeInTheDocument();
  },
};

export const EndingSmallestTargetSize: Story = {
  globals: { viewport: { value: "smallestTarget" } },
  args: { elapsedTime: null, ending: true },
  play: async ({ canvas, canvasElement }) => {
    const page = canvasElement.ownerDocument.documentElement;
    await expect([page.clientWidth, page.clientHeight]).toEqual([1280, 640]);
    await expect([page.scrollWidth, page.scrollHeight]).toEqual([1280, 640]);
    await loadFont();
    const start = canvas.getByRole("button", { name: "発表計測スタート" });
    await expect(lineCount(start)).toBe(1);
    await expect(start.scrollWidth).toBeLessThanOrEqual(start.clientWidth);
    const end = canvas.getByRole("button", { name: "終了中" });
    await expect(end).toBeDisabled();
    await expect(getComputedStyle(end).opacity).toBe("0.7");
  },
};

export const ExtractingWords: Story = {
  args: {
    wordCloud: (
      <WordCloud
        words={cloudWords}
        variant="presenterTool"
        emptyText="コメントはまだありません"
        extracting
      />
    ),
  },
  play: async ({ canvas }) => {
    const cloud = within(canvas.getByRole("region", { name: "みんなの注目！" }));
    await expect(cloud.getByRole("status")).toHaveTextContent("ことばを抽出中…");
    await waitFor(() => expect(cloud.getByText("おじかわいい")).toBeVisible(), { timeout: 3000 });
  },
};

export const EmptyExtractingWords: Story = {
  args: {
    exclamations: recent.slice(0, 1),
    wordCloud: (
      <WordCloud
        words={[]}
        variant="presenterTool"
        emptyText="コメントはまだありません"
        extracting
      />
    ),
  },
  play: async ({ canvas }) => {
    const cloud = within(canvas.getByRole("region", { name: "みんなの注目！" }));
    await expect(cloud.getByRole("status")).toHaveTextContent("ことばを抽出中…");
    await expect(cloud.queryByText("コメントはまだありません")).not.toBeInTheDocument();
  },
};

export const EmptyScript: Story = {
  args: {
    currentSlide: 1,
    slides: [
      { imageUrl: currentImageUrl, script: "" },
      { imageUrl: nextImageUrl, script: " \u3000\n\t " },
      { imageUrl: currentImageUrl, script: "スライド 3 の台本です。" },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    const scriptSection = within(canvas.getByRole("region", { name: "現在のスライドの台本" }));
    await expect(scriptSection.getByText("台本はありません")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "次のスライド" }));
    await expect(scriptSection.getByText("台本はありません")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "次のスライド" }));
    await expect(scriptSection.getByText("スライド 3 の台本です。")).toBeVisible();
    await expect(scriptSection.queryByText("台本はありません")).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "前のスライド" }));
    await userEvent.click(canvas.getByRole("button", { name: "前のスライド" }));
    await expect(scriptSection.getByText("台本はありません")).toBeVisible();
  },
};

export const LongScript: Story = {
  args: {
    currentSlide: 1,
    slides: [
      { imageUrl: currentImageUrl, script: longScript },
      { imageUrl: nextImageUrl, script: "次のスライドの台本です。" },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    const scriptSection = within(canvas.getByRole("region", { name: "現在のスライドの台本" }));
    const decrease = scriptSection.getByRole("button", { name: "文字を小さくする" });
    const increase = scriptSection.getByRole("button", { name: "文字を大きくする" });
    const textElement = scriptSection.getByText(/まず最初に/);

    await expect(decrease).toBeEnabled();
    await expect(increase).toBeEnabled();
    await expect(scriptSection.getByText("22")).toBeVisible();
    await expect(getComputedStyle(textElement).fontWeight).toBe("700");
    await expect(getComputedStyle(textElement).fontSize).toBe("22px");
    await expect(textElement.scrollHeight).toBeGreaterThan(textElement.clientHeight);

    for (let i = 0; i < 5; i++) await userEvent.click(increase);
    await expect(scriptSection.getByText("32")).toBeVisible();
    await expect(getComputedStyle(textElement).fontSize).toBe("32px");
    await expect(increase).toBeDisabled();
    await expect(decrease).toBeEnabled();

    for (let i = 0; i < 8; i++) await userEvent.click(decrease);
    await expect(scriptSection.getByText("16")).toBeVisible();
    await expect(getComputedStyle(textElement).fontSize).toBe("16px");
    await expect(decrease).toBeDisabled();
    await expect(increase).toBeEnabled();

    await userEvent.click(canvas.getByRole("button", { name: "次のスライド" }));
    await expect(scriptSection.getByText("16")).toBeVisible();
    await expect(decrease).toBeDisabled();
    await expect(
      getComputedStyle(scriptSection.getByText("次のスライドの台本です。")).fontSize,
    ).toBe("16px");

    await userEvent.click(canvas.getByRole("button", { name: "前のスライド" }));
    for (let i = 0; i < 3; i++) await userEvent.click(increase);
    increase.blur();
    await expect(scriptSection.getByText("22")).toBeVisible();
  },
};

export const ManyExclamations: Story = {
  args: {
    exclamations: Array.from({ length: 24 }, (_, i) => ({
      id: String(i),
      slideNumber: Math.max(1, 4 - Math.floor(i / 6)),
      kind: EXCLAMATION_KINDS[i % EXCLAMATION_KINDS.length]!.id,
      username: i % 3 === 0 ? null : "聴取者",
      presentationTime: i < 13 ? `0:${String(12 - i).padStart(2, "0")}` : "開始前",
      text: `スライドを見て届いたコメント ${24 - i}`,
      reactionCounts: i % 4 === 0 ? { wa: i + 1, atsui: 1 } : {},
    })),
  },
};

export const RecentSlideNumbers: Story = {
  args: {
    exclamations: [
      {
        id: "r1",
        slideNumber: 12,
        kind: "wa",
        username: "gjpqy 太郎",
        presentationTime: "100:00",
        text: "Typography の happy query が2行になっても縦に切れないか確かめる",
        reactionCounts: {},
      },
      {
        id: "r2",
        slideNumber: 1,
        kind: "naruhodo",
        username: "Jiggly Puppy Query 太郎 gjpqy の長いユーザーネーム",
        presentationTime: "開始前",
        text: "長い名前のあとでも時刻と1枚目が折り返して崩れない",
        reactionCounts: {},
      },
      {
        id: "r3",
        slideNumber: 12,
        kind: "naichau",
        username: null,
        presentationTime: "0:45",
        text: "ゲストの行でも12枚目とプレゼン時間が紛れない",
        reactionCounts: {},
      },
      {
        id: "r4",
        slideNumber: 4,
        kind: "omoshiroi",
        username: "おもしろ太郎",
        presentationTime: "0:12",
        text: "オモシロイ！の行の見え方",
        reactionCounts: {},
      },
      {
        id: "r5",
        slideNumber: 9,
        kind: "kininaru",
        username: "キニナル花子",
        presentationTime: "0:08",
        text: "キニナル！の行の見え方",
        reactionCounts: {},
      },
      {
        id: "r6",
        slideNumber: 2,
        kind: "atsui",
        username: "アツイ次郎",
        presentationTime: "0:03",
        text: "アツイ！の行の見え方",
        reactionCounts: {},
      },
    ],
  },
  play: async ({ canvas }) => {
    await document.fonts.ready;
    const recentCard = within(canvas.getByRole("region", { name: "みんなの新着！" }));
    const badges = [
      ...recentCard.getAllByText("12枚目"),
      recentCard.getByText("1枚目"),
      recentCard.getByText("4枚目"),
      recentCard.getByText("9枚目"),
      recentCard.getByText("2枚目"),
    ];
    for (const badge of badges) {
      await expect(badge).toBeVisible();
      await expect(lineCount(badge)).toBe(1);
    }
    const items = recentCard.getAllByRole("listitem");
    for (const item of items) {
      const spans = item.querySelectorAll("span");
      const timeRect = spans[1]!.getBoundingClientRect();
      const badgeRect = spans[2]!.getBoundingClientRect();
      const sameLine = badgeRect.top < timeRect.bottom && timeRect.top < badgeRect.bottom;
      if (sameLine) {
        await expect(badgeRect.left).toBeGreaterThan(timeRect.right);
      } else {
        await expect(badgeRect.top).toBeGreaterThan(timeRect.bottom);
      }
      for (const el of item.querySelectorAll("div, span, p")) {
        await expect(getComputedStyle(el).overflowY).not.toBe("hidden");
      }
    }
  },
};

export const MenuOpen: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "発表メニュー" });
    await userEvent.click(trigger);
    const body = within(canvasElement.ownerDocument.body);
    const menu = await body.findByRole("menu");
    await waitFor(() => expect(menu).toBeVisible());
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(body.getByRole("menuitem", { name: "発表画面を開く" })).toBeVisible();
    await expect(body.getByRole("menuitem", { name: "経過時間をリセット" })).toBeVisible();
  },
};

export const ResetTimerConfirmation: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "発表メニュー" }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("menuitem", { name: "経過時間をリセット" }));
    const dialog = await body.findByRole("alertdialog", {
      name: "経過時間をリセットしますか？",
    });
    await expect(dialog).toHaveAccessibleDescription(
      "経過時間が 0:00 に戻ります\nこれまでの「！」の時間は「開始前」になります",
    );
  },
};

export const EndConfirmation: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "終了" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("alertdialog", {
      name: "発表を終了しますか？",
    });
    await expect(dialog).toHaveAccessibleDescription("");
  },
};

export const PrepareConfirmation: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "発表メニュー" }));
    await userEvent.click(await body.findByRole("menuitem", { name: "準備に戻る" }));
    await expect(
      await body.findByRole("alertdialog", { name: "準備に戻りますか？" }),
    ).toBeVisible();
  },
};

// 知らせはサーバーにつなぐ部分が出すので、画面と並べて見た目を確かめる
export const ConnectionLost: Story = {
  render: (args) => (
    <>
      <InteractiveScreen {...args} />
      <ConnectionLostNotice status="reconnecting" />
    </>
  ),
};

function OperationFailedNotice() {
  usePersistentNotice("スライドを切り替えられませんでした");
  return null;
}

export const OperationFailed: Story = {
  render: (args) => (
    <>
      <InteractiveScreen {...args} />
      <OperationFailedNotice />
    </>
  ),
};

export const JoinLinkCopied: Story = {
  play: async ({ canvas, userEvent }) => {
    spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await userEvent.click(canvas.getByRole("button", { name: "参加リンクをコピー" }));
    await expect(canvas.getByRole("status")).toHaveTextContent("参加リンクをコピーしました");
  },
};

function ScreenWithCopyFailedNotice(props: PresenterToolScreenProps) {
  const notice = useNotice();
  return (
    <InteractiveScreen
      {...props}
      onCopyJoinLinkFailed={() => {
        props.onCopyJoinLinkFailed();
        notice.show("参加リンクをコピーできませんでした");
      }}
    />
  );
}

export const JoinLinkCopyFailed: Story = {
  render: (args) => <ScreenWithCopyFailedNotice {...args} />,
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    await userEvent.click(canvas.getByRole("button", { name: "参加リンクをコピー" }));
    await expect(args.onCopyJoinLinkFailed).toHaveBeenCalledOnce();
    // 知らせは画面の外のポータルに、透明から出てくる
    const notice = await within(canvasElement.ownerDocument.body).findByText(
      "参加リンクをコピーできませんでした",
    );
    await waitFor(() => expect(notice).toBeVisible());
  },
};

// Enter のほかのキーはフォーカスのあるボタンを押さず、Enter は Tab で移したボタンを押してスライドを切り替えないことを確かめる
export const SlideNavigation: Story = {
  args: { currentSlide: 1, exclamations: [], elapsedTime: null },
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    const shows = async (slideNumber: number) =>
      expect(
        await canvas.findByRole("img", { name: `現在のスライド ${slideNumber}` }),
      ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "前のスライド" })).toBeDisabled();
    const start = canvas.getByRole("button", { name: "発表計測スタート" });
    start.focus();
    await userEvent.keyboard("{ArrowLeft}{ArrowUp}{PageUp}{Home}");
    await shows(1);
    await userEvent.keyboard("[Space]");
    await shows(2);
    await expect(args.onStartTimer).not.toHaveBeenCalled();
    start.blur();
    await userEvent.keyboard("{Enter}");
    await shows(3);
    await userEvent.keyboard("{ArrowRight}");
    await shows(4);
    await userEvent.keyboard("{ArrowDown}");
    await shows(5);
    await userEvent.keyboard("{PageDown}");
    await shows(6);
    await userEvent.keyboard("{End}");
    await shows(slides.length);
    await userEvent.keyboard("{ArrowLeft}");
    await shows(slides.length - 1);
    await userEvent.keyboard("{ArrowUp}");
    await shows(slides.length - 2);
    await userEvent.keyboard("{PageUp}");
    await shows(slides.length - 3);
    await userEvent.keyboard("{Home}");
    await shows(1);
    await userEvent.click(canvas.getByRole("button", { name: "次のスライドへ進む" }));
    await shows(2);
    await userEvent.click(canvas.getByRole("button", { name: "次のスライド" }));
    await shows(3);
    await userEvent.click(canvas.getByRole("button", { name: "前のスライド" }));
    await shows(2);
    moveFocus(canvas.getByRole("button", { name: "次のスライド" }), "tab");
    await userEvent.keyboard("{Enter}");
    await shows(3);
    await expect(args.onSwitchSlide).toHaveBeenCalledTimes(18);
    await expect(args.onStartTimer).not.toHaveBeenCalled();

    moveFocus(start, "tab");
    await userEvent.keyboard("{Enter}");
    await expect(args.onStartTimer).toHaveBeenCalledOnce();
    await expect(await canvas.findByRole("timer")).toHaveTextContent("0:00");
    const body = within(canvasElement.ownerDocument.body);
    const menu = canvas.getByRole("button", { name: "発表メニュー" });
    moveFocus(menu, "tab");
    await userEvent.keyboard("{Enter}");
    const menuPopup = await body.findByRole("menu");
    await waitFor(() => expect(menuPopup).toBeVisible());
    await userEvent.keyboard("{ArrowDown}{ArrowRight}{End}{Escape}");
    await waitFor(() => expect(body.queryByRole("menu")).not.toBeInTheDocument());
    await shows(3);
    await expect(args.onSwitchSlide).toHaveBeenCalledTimes(18);
    await userEvent.click(menu);
    await userEvent.click(await body.findByRole("menuitem", { name: "経過時間をリセット" }));
    await expect(
      await body.findByRole("alertdialog", { name: "経過時間をリセットしますか？" }),
    ).toBeVisible();
    await userEvent.keyboard("{ArrowRight}{End}");
    await shows(3);
    await expect(args.onSwitchSlide).toHaveBeenCalledTimes(18);
    (await body.findByRole("button", { name: "キャンセル" })).focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(body.queryByRole("alertdialog")).not.toBeInTheDocument());
    await expect(args.onResetTimer).not.toHaveBeenCalled();
    await expect(canvas.getByRole("timer")).toHaveTextContent("0:00");
    await userEvent.click(menu);
    await userEvent.click(await body.findByRole("menuitem", { name: "経過時間をリセット" }));
    await userEvent.click(await body.findByRole("button", { name: "リセットする" }));
    await expect(args.onResetTimer).toHaveBeenCalledOnce();
    await expect(await canvas.findByRole("button", { name: "発表計測スタート" })).toBeVisible();

    await userEvent.click(menu);
    await userEvent.click(await body.findByRole("menuitem", { name: "準備に戻る" }));
    (await body.findByRole("button", { name: "キャンセル" })).focus();
    await userEvent.keyboard("{Enter}");
    await expect(body.queryByRole("alertdialog")).not.toBeInTheDocument();
    await expect(args.onPrepare).not.toHaveBeenCalled();
    await shows(3);
    await expect(args.onSwitchSlide).toHaveBeenCalledTimes(18);
    await userEvent.click(menu);
    await userEvent.click(await body.findByRole("menuitem", { name: "準備に戻る" }));
    await userEvent.click(await body.findByRole("button", { name: "準備に戻る" }));
    await expect(args.onPrepare).toHaveBeenCalledOnce();

    const end = canvas.getByRole("button", { name: "終了" });
    moveFocus(end, "tab");
    await userEvent.keyboard("{Enter}");
    (await body.findByRole("button", { name: "キャンセル" })).focus();
    await userEvent.keyboard("{Enter}");
    await expect(body.queryByRole("alertdialog")).not.toBeInTheDocument();
    await expect(args.onEnd).not.toHaveBeenCalled();
    await shows(3);
    await expect(args.onSwitchSlide).toHaveBeenCalledTimes(18);
    await userEvent.click(end);
    await userEvent.click(await body.findByRole("button", { name: "発表を終了" }));
    await expect(args.onEnd).toHaveBeenCalledOnce();
  },
};

// マウスで押したボタンにフォーカスが残っていても、Enter は次のスライドに切り替える
export const EnterAfterClickingButton: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const previous = canvas.getByRole("button", { name: "前のスライド" });
    await userEvent.click(previous);
    moveFocus(previous, "mouse");
    await expect(await canvas.findByRole("img", { name: "現在のスライド 3" })).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByRole("img", { name: "現在のスライド 4" })).toBeVisible();

    const writeText = spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    moveFocus(canvas.getByRole("button", { name: "参加リンクをコピー" }), "mouse");
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByRole("img", { name: "現在のスライド 5" })).toBeVisible();
    await expect(args.onSwitchSlide).toHaveBeenLastCalledWith("next");
    await expect(writeText).not.toHaveBeenCalled();
  },
};

// Tab でフォーカスを移したボタンは Enter で押され、スライドは切り替わらない
export const EnterOnTabFocusedButton: Story = {
  play: async ({ canvas, canvasElement, userEvent, args }) => {
    moveFocus(canvas.getByRole("button", { name: "前のスライド" }), "tab");
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByRole("img", { name: "現在のスライド 3" })).toBeVisible();

    moveFocus(canvas.getByRole("button", { name: "終了" }), "tab");
    await userEvent.keyboard("{Enter}");
    await expect(
      await within(canvasElement.ownerDocument.body).findByRole("alertdialog"),
    ).toBeVisible();
    await expect(args.onSwitchSlide).toHaveBeenCalledOnce();
    await expect(args.onSwitchSlide).toHaveBeenLastCalledWith("previous");
  },
};

// 大きさの stories の play は、globals で指定した大きさで開いたときに通る
export const SmallestTargetSize: Story = {
  globals: { viewport: { value: "smallestTarget" } },
  args: {
    elapsedTime: null,
    textlessExclamations: [],
    exclamations: Array.from({ length: 6 }, (_, i) => ({
      id: String(i),
      slideNumber: i % 2 === 0 ? 12 : 1,
      kind: "wa" as const,
      username: i === 0 ? "gjpqy 太郎" : "聴取者",
      presentationTime: i === 1 ? "開始前" : "0:12",
      text: `2行になる長さのコメントでも、新しい2件が見える ${i}`,
      reactionCounts: {},
    })),
    wordCloud: tightCloud,
  },
  play: async ({ canvas, canvasElement }) => {
    const page = canvasElement.ownerDocument.documentElement;
    await expect([page.clientWidth, page.clientHeight]).toEqual([1280, 640]);
    await expect([page.scrollWidth, page.scrollHeight]).toEqual([1280, 640]);
    await loadFont();
    const start = canvas.getByRole("button", { name: "発表計測スタート" });
    await expect(getComputedStyle(start).fontSize).toBe("26px");
    await expect(lineCount(start)).toBe(1);
    await expect(start.scrollWidth).toBeLessThanOrEqual(start.clientWidth);
    const recentCard = within(canvas.getByRole("region", { name: "みんなの新着！" }));
    const list = recentCard.getByRole("list");
    const { bottom } = list.getBoundingClientRect();
    const visible = recentCard
      .getAllByRole("listitem")
      .filter((item) => item.getBoundingClientRect().bottom <= bottom);
    await expect(visible.length).toBeGreaterThanOrEqual(2);
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    for (const badge of [
      recentCard.getAllByText("12枚目")[0]!,
      recentCard.getAllByText("1枚目")[0]!,
    ]) {
      await expect(lineCount(badge)).toBe(1);
    }
    await expectAllTightWords(canvasElement);
  },
};

export const TallerTargetSize: Story = {
  globals: { viewport: { value: "tallerTarget" } },
  args: { wordCloud: tightCloud },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.ownerDocument.documentElement.clientHeight).toBe(800);
    await expectAllTightWords(canvasElement);
  },
};

export const BelowTargetSize: Story = {
  globals: { viewport: { value: "belowTarget" } },
  args: { elapsedTime: "100:00" },
  play: async ({ canvas, canvasElement }) => {
    const page = canvasElement.ownerDocument.documentElement;
    await expect([page.clientWidth, page.clientHeight]).toEqual([1279, 639]);
    await expect([page.scrollWidth, page.scrollHeight]).toEqual([1280, 640]);
    await loadFont();
    const timer = canvas.getByRole("timer");
    await expect(getComputedStyle(timer).fontSize).toBe("64px");
    await expect(timer.getBoundingClientRect().width).toBeLessThanOrEqual(
      timer.parentElement!.clientWidth,
    );
  },
};

export const SmallestTargetSizeWithTextless: Story = {
  globals: { viewport: { value: "smallestTarget" } },
  args: {
    elapsedTime: null,
    exclamations: [
      ...recent.map((item) => ({ ...item, reactionCounts: {} })),
      {
        id: "4",
        slideNumber: 2,
        kind: "kininaru",
        username: "聴取者",
        presentationTime: "0:08",
        text: "その仕組みをもっと聞きたい",
        reactionCounts: {},
      },
      {
        id: "5",
        slideNumber: 1,
        kind: "atsui",
        username: "聴取者",
        presentationTime: "開始前",
        text: "最初のスライドから引き込まれた",
        reactionCounts: {},
      },
    ],
    textlessExclamations: defaultTextless,
    wordCloud: tightCloud,
  },
  play: async ({ canvas, canvasElement }) => {
    const page = canvasElement.ownerDocument.documentElement;
    await expect([page.clientWidth, page.clientHeight]).toEqual([1280, 640]);
    await expect([page.scrollWidth, page.scrollHeight]).toEqual([1280, 640]);
    await loadFont();
    const recentCard = within(canvas.getByRole("region", { name: "みんなの新着！" }));
    const lane = recentCard.getByLabelText("文章のない「！」の新着");
    await expect(lane).toBeVisible();
    const list = recentCard.getByRole("list");
    await expect(lane.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      list.getBoundingClientRect().top + 1,
    );
    const { bottom } = list.getBoundingClientRect();
    const visible = recentCard
      .getAllByRole("listitem")
      .filter((item) => item.getBoundingClientRect().bottom <= bottom);
    await expect(visible.length).toBeGreaterThanOrEqual(2);
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    await expectAllTightWords(canvasElement);
  },
};

const INITIAL_LIVE_TEXTLESS: Exclamation[] = [
  {
    id: "l-1",
    slideNumber: 1,
    position: null,
    kind: "naruhodo",
    text: null,
    username: null,
    sentAt: 1000,
  },
  {
    id: "l-2",
    slideNumber: 2,
    position: null,
    kind: "wa",
    text: null,
    username: null,
    sentAt: 2000,
  },
  {
    id: "l-3",
    slideNumber: 2,
    position: null,
    kind: "wa",
    text: null,
    username: null,
    sentAt: 2100,
  },
  {
    id: "l-4",
    slideNumber: 3,
    position: null,
    kind: "omoshiroi",
    text: null,
    username: null,
    sentAt: 3000,
  },
  {
    id: "l-5",
    slideNumber: 4,
    position: null,
    kind: "kininaru",
    text: null,
    username: null,
    sentAt: 4000,
  },
  {
    id: "l-6",
    slideNumber: 4,
    position: null,
    kind: "kininaru",
    text: null,
    username: null,
    sentAt: 4100,
  },
  {
    id: "l-7",
    slideNumber: 4,
    position: null,
    kind: "kininaru",
    text: null,
    username: null,
    sentAt: 4200,
  },
];

function LiveTextlessScreen(props: PresenterToolScreenProps) {
  const [raw, setRaw] = useState<readonly Exclamation[]>(INITIAL_LIVE_TEXTLESS);
  const [elapsedSeconds, setElapsedSeconds] = useState(12);
  const textlessExclamations = useMemo(() => textlessExclamationGroups(raw), [raw]);
  const append = (kind: ExclamationKindId) => {
    setRaw((current) => [
      ...current,
      {
        id: `live-${current.length + 1}`,
        slideNumber: 4,
        position: null,
        kind,
        text: null,
        username: null,
        sentAt: 5000 + current.length * 100,
      },
    ]);
  };
  return (
    <div className="relative">
      <PresenterToolScreen
        {...props}
        elapsedTime={`0:${String(elapsedSeconds).padStart(2, "0")}`}
        textlessExclamations={textlessExclamations}
      />
      <div
        role="toolbar"
        aria-label="文章のない「！」の送信シミュレーション"
        className="fixed top-3 left-3 z-50 flex flex-wrap gap-1.5 rounded-lg border border-dark-border bg-dark-surface/95 p-1.5 shadow-lg"
      >
        {EXCLAMATION_KINDS.map((kind) => (
          <button
            key={kind.id}
            type="button"
            onClick={() => append(kind.id)}
            className="rounded border border-dark-border bg-dark-bg px-2 py-1 text-xs font-bold text-dark-text hover:border-dark-text/40"
          >
            {`${kind.name}を追加`}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setElapsedSeconds((seconds) => seconds + 1)}
          className="rounded border border-dark-border bg-dark-bg px-2 py-1 text-xs font-bold text-dark-text hover:border-dark-text/40"
        >
          タイマーを1秒進める
        </button>
      </div>
    </div>
  );
}

export const TextlessStreamLive: Story = {
  render: (args) => <LiveTextlessScreen {...args} />,
  play: async ({ canvas, userEvent }) => {
    const recentCard = within(canvas.getByRole("region", { name: "みんなの新着！" }));
    const lane = recentCard.getByLabelText("文章のない「！」の新着");
    const track = lane.firstElementChild as HTMLElement;

    const headBefore = track.children[0] as HTMLElement;
    const secondBefore = track.children[1] as HTMLElement;
    const headLeftBefore = headBefore.getBoundingClientRect().left;
    const secondLeftBefore = secondBefore.getBoundingClientRect().left;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    await expect(within(lane).getByText("キニナル！")).toBeVisible();
    await expect(within(lane).getByText("×3")).toBeVisible();

    // 同じ種類を連打すると先頭の同一 DOM ノードのまま ×4 に増え、タイマー再描画でもアニメーションが打ち切られない
    await userEvent.click(canvas.getByRole("button", { name: "キニナル！を追加" }));
    await expect(track.children[0]).toBe(headBefore);
    await expect(within(headBefore).getByText("×4")).toBeVisible();
    const bumpAnimation = headBefore.getAnimations()[0];
    if (!reducedMotion) {
      await expect(bumpAnimation?.playState).toBe("running");
    }

    await userEvent.click(canvas.getByRole("button", { name: "タイマーを1秒進める" }));
    await expect(canvas.getByRole("timer")).toHaveTextContent("0:13");
    if (!reducedMotion) {
      await expect(bumpAnimation?.playState).toBe("running");
    }

    // 続けて別種類を2件連続で送ると、前のスライド途中の位置から飛ばずに右へ継続移動する
    await userEvent.click(canvas.getByRole("button", { name: "アツイ！を追加" }));
    const firstSlide = headBefore.getAnimations()[0];
    if (!reducedMotion) {
      await expect(firstSlide?.playState).toBe("running");
    }

    const leftRightBeforeSecond = headBefore.getBoundingClientRect().left;
    // 1件目のスライド中に間を置かず2件目を到着させる
    canvas.getByRole("button", { name: "ワァ！を追加" }).click();
    await waitFor(() => expect(track.children[2]).toBe(headBefore));

    const leftRightAfterSecond = headBefore.getBoundingClientRect().left;
    if (!reducedMotion) {
      const secondSlide = headBefore.getAnimations()[0];
      await expect(secondSlide?.playState).toBe("running");
      await expect(secondSlide).not.toBe(firstSlide);
      const startTransform = String(
        (secondSlide?.effect as KeyframeEffect | null)?.getKeyframes()[0]?.transform ?? "",
      );
      const match = /translateX\((-?\d+(?:\.\d+)?)px\)/.exec(startTransform);
      const startFrom = match ? Number(match[1]) : 0;
      // 位置計測前に cancel() されていた場合は 2 件目の押し出し幅（約 -30px）だけになる。途中位置を引き継いでいるためそれより大きく負になる
      await expect(startFrom).toBeLessThan(-50);
      // 2件目到着の前後で表示位置が先へ飛ばず連続していること
      await expect(Math.abs(leftRightAfterSecond - leftRightBeforeSecond)).toBeLessThan(20);
    }

    // 新着チップは透明からスケールして出てくるので、表示されるまで待つ
    await waitFor(() => expect(within(lane).getByText("ワァ！")).toBeVisible());
    await expect(within(headBefore).queryByText("キニナル！")).not.toBeInTheDocument();
    await expect(within(headBefore).getByText("×4")).toBeVisible();
    await waitFor(async () => {
      await expect(headBefore.getBoundingClientRect().left).toBeGreaterThan(headLeftBefore);
      await expect(secondBefore.getBoundingClientRect().left).toBeGreaterThan(secondLeftBefore);
    });

    // 新しい先頭をさらに同種連打すると ×2 になる
    await userEvent.click(canvas.getByRole("button", { name: "ワァ！を追加" }));
    await waitFor(() =>
      expect(within(track.children[0] as HTMLElement).getByText("×2")).toBeVisible(),
    );
  },
};
