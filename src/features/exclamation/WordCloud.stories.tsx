import type { Exclamation, ExclamationWords } from "@shared/exclamation";
import { EXCLAMATION_KIND_IDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useState } from "react";
import { wholeTextWords } from "./stories/whole-text-words";
import { type CloudWord, countWords } from "./word-cloud";
import { WORD_CLOUD_VARIANTS, WordCloud, type WordCloudVariant } from "./WordCloud";

// 文章と、その文章の「！」の件数
const SAMPLE_TEXTS: [string, number][] = [
  ["すごい", 24],
  ["わかりやすい", 17],
  ["それな", 12],
  ["天才", 10],
  ["デモ見たい", 9],
  ["なるほど", 8],
  ["アツい", 7],
  ["Good", 6],
  ["質問あります", 5],
  ["かわいい", 5],
  ["草", 4],
  ["もう一回見たい", 4],
  ["その発想はなかった", 3],
  ["UI がきれい", 3],
  ["勉強になる", 3],
  ["実装どうやったの", 2],
  ["ナイス", 2],
  ["待ってました", 2],
  ["神スライド", 1],
  ["早口", 1],
  ["感動した", 1],
  ["使ってみたい", 1],
  ["拍手", 1],
  ["データ見せて", 1],
];

// 30語を超える言葉が出入りするように、SAMPLE_TEXTS に足して使う文章
const EXTRA_TEXTS = [
  "鳥肌立った",
  "BGM いいね",
  "それ知りたかった",
  "伏線回収",
  "えらい",
  "優勝",
  "手元見せて",
  "続きが気になる",
  "わかる",
  "最高",
  "ここ大事",
  "笑った",
  "仕組みを詳しく知りたいので、あとで資料を共有してもらえるとうれしいです",
  "時間配分が完璧",
  "音が気持ちいい",
  "スライドのデザインが好き",
];

const LONG_TEXT =
  "発表の最初に見せてくれたデモの動きがなめらかで、どうやって作ったのかとても気になりました";

function countSample(exclamations: readonly Exclamation[]) {
  return countWords(exclamations, wholeTextWords(exclamations));
}

// 文章ごとに種類をずらして、言葉の色がばらけるようにする
function sampleExclamations(texts: [string, number, ExclamationKindId?][]): Exclamation[] {
  return texts.flatMap(([text, count, kind], textIndex) =>
    Array.from({ length: count }, (_, i) => ({
      id: `${textIndex}-${i}`,
      slideNumber: (i % 5) + 1,
      position: { x: 0.5, y: 0.5 },
      kind: kind ?? EXCLAMATION_KIND_IDS[textIndex % EXCLAMATION_KIND_IDS.length] ?? "wa",
      text,
      username: null,
      sentAt: textIndex * 100 + i,
    })),
  );
}

// 振り返り画面の枠の幅は、横幅 1440px の画面から一覧と余白を除いた幅
const FRAME_CLASS_NAMES = {
  presenterTool: "h-66 max-w-118",
  review: "h-99.5 max-w-272",
} as const satisfies Record<WordCloudVariant, string>;

function Frame({ variant, children }: { variant: WordCloudVariant; children: ReactNode }) {
  return <div className={`w-full bg-dark-bg ${FRAME_CLASS_NAMES[variant]}`}>{children}</div>;
}

const meta = {
  component: WordCloud,
  args: { variant: "presenterTool" },
  argTypes: { variant: { options: WORD_CLOUD_VARIANTS, control: { type: "radio" } } },
  decorators: [
    (Story, { args, parameters }) =>
      parameters.frame === false ? (
        <Story />
      ) : (
        <Frame variant={args.variant}>
          <Story />
        </Frame>
      ),
  ],
} satisfies Meta<typeof WordCloud>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { words: [], emptyText: "コメントはまだありません" } };

export const Loading: Story = {
  args: { words: [], emptyText: "コメントはまだありません", loading: true },
};

export const EmptyExtracting: Story = {
  args: { words: [], emptyText: "コメントはまだありません", extracting: true },
};

export const Few: Story = {
  args: {
    words: countSample(
      sampleExclamations([
        ["おじかわいい", 12, "wa"],
        ["完成度高い", 5, "naruhodo"],
        ["おじ変身", 5, "atsui"],
        ["なぜおじさん", 2, "kininaru"],
        ["おもしろい", 1, "omoshiroi"],
      ]),
    ),
  },
};

export const Extracting: Story = { args: { ...Few.args, extracting: true } };

// 発表の始めのように、どの言葉も1件のとき
export const AllSameCount: Story = {
  args: {
    words: countSample(sampleExclamations(SAMPLE_TEXTS.slice(0, 12).map(([text]) => [text, 1]))),
  },
};

export const Many: Story = { args: { words: countSample(sampleExclamations(SAMPLE_TEXTS)) } };

export const ManyExtracting: Story = { args: { ...Many.args, extracting: true } };

export const ReviewFew: Story = { args: { ...Few.args, variant: "review" } };

export const ReviewAllSameCount: Story = {
  args: { ...AllSameCount.args, variant: "review" },
};

export const ReviewMany: Story = { args: { ...Many.args, variant: "review" } };

export const ReviewLongText: Story = {
  args: {
    words: countSample(
      sampleExclamations([
        [LONG_TEXT, 8],
        ["すごい", 6],
        [EXTRA_TEXTS[12] ?? "", 3],
        ["なるほど", 2],
        ["草", 1],
      ]),
    ),
    variant: "review",
  },
};

export const ReviewNarrow: Story = {
  args: { ...Many.args, variant: "review" },
  decorators: [
    (Story) => (
      <div className="h-full w-120">
        <Story />
      </div>
    ),
  ],
};

// 件数が1件ずつ違う30語を2つの画面のカードに並べ、どちらも件数の多い言葉ほど大きく出ることを確かめる
function SizeOrderByVariant({ words }: { words: readonly CloudWord[] }) {
  return (
    <div className="flex flex-col gap-4">
      {WORD_CLOUD_VARIANTS.map((variant) => (
        <Frame key={variant} variant={variant}>
          <WordCloud words={words} variant={variant} />
        </Frame>
      ))}
    </div>
  );
}

export const SizeOrderByScreen: Story = {
  args: {
    words: countSample(
      sampleExclamations(Array.from({ length: 30 }, (_, i) => [`No${30 - i}`, 30 - i])),
    ),
  },
  parameters: { frame: false },
  render: ({ words }) => <SizeOrderByVariant words={words} />,
};

export const LongText: Story = {
  args: {
    words: countSample(
      sampleExclamations([
        [LONG_TEXT, 8],
        ["すごい", 6],
        [EXTRA_TEXTS[12] ?? "", 3],
        ["なるほど", 2],
        ["草", 1],
      ]),
    ),
  },
};

// 長い言葉が1つだけ大きいときは、省略記号で切らずに全体を小さくして収める
export const LongWordOnTop: Story = {
  args: {
    words: countSample(
      sampleExclamations([
        ["数理モデリング", 8, "naruhodo"],
        ["すごい", 1, "wa"],
        ["草", 1, "omoshiroi"],
      ]),
    ),
  },
};

// カードが狭く、一番件数の少ない言葉が一番小さい文字でも幅に収まらないときは、全体を小さくせずにその言葉だけを切る
export const LongWordAtBottom: Story = {
  args: {
    words: countSample(
      sampleExclamations([
        ["すごい", 8, "wa"],
        ["なるほど", 4, "naruhodo"],
        [EXTRA_TEXTS[12] ?? "", 1, "kininaru"],
      ]),
    ),
  },
  decorators: [
    (Story) => (
      <div className="h-full w-80">
        <Story />
      </div>
    ),
  ],
};

// 言い換えは同じ言葉に、1つのコメントの中の同じ言葉は1件に数え、1文字の言葉も数える
const COUNTED: [string, ExclamationKindId, string[]][] = [
  ["おじかわいい", "wa", ["おじかわいい"]],
  ["おじ可愛い", "wa", ["おじかわいい"]],
  ["かわいいおじ", "wa", ["おじかわいい"]],
  ["いいねいいね", "atsui", ["いいね", "いいね"]],
  ["いいね", "atsui", ["いいね"]],
  ["草", "omoshiroi", ["草"]],
  ["完成度高い", "naruhodo", ["完成度高い"]],
  ["完成度は高くない", "kininaru", ["完成度は高くない"]],
];
const countedExclamations = sampleExclamations(COUNTED.map(([text, kind]) => [text, 1, kind]));
const countedWords: ExclamationWords[] = countedExclamations.map((exclamation, i) => ({
  exclamationId: exclamation.id,
  words: (COUNTED[i]?.[2] ?? []).map((text) => ({ id: text, text })),
}));

export const CountedPerComment: Story = {
  args: { words: countWords(countedExclamations, countedWords) },
};

const LIVE_TEXTS = [...SAMPLE_TEXTS.map(([text]) => text), ...EXTRA_TEXTS];

// 並びの前の文章ほど選ばれやすくする。後ろの文章もときどき届き、30語の入れ替わりが起きる
function pickText(): string {
  const weights = LIVE_TEXTS.map((_, i) => 1 / (i + 1));
  let rest = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (const [i, weight] of weights.entries()) {
    rest -= weight;
    if (rest < 0) return LIVE_TEXTS[i] ?? "";
  }
  return LIVE_TEXTS[0] ?? "";
}

// 0.2秒ごとに「！」が届き続けるようすを再現する。表示の更新は1秒に1回までにまとまる。
// nextText は届いた件数から次の文章を返す
function LiveWordCloud({
  nextText,
  variant,
}: {
  nextText: (arrived: number) => string;
  variant: WordCloudVariant;
}) {
  const [exclamations, setExclamations] = useState<Exclamation[]>([]);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setExclamations((previous) => [
        ...previous,
        {
          id: String(previous.length),
          slideNumber: 1,
          position: { x: 0.5, y: 0.5 },
          kind: EXCLAMATION_KIND_IDS[previous.length % EXCLAMATION_KIND_IDS.length] ?? "wa",
          text: nextText(previous.length),
          username: null,
          sentAt: previous.length,
        },
      ]);
    }, 200);
    return () => clearInterval(timer);
  }, [running, nextText]);

  const words = countSample(exclamations);

  return (
    <div className="flex flex-col gap-2">
      <Frame variant={variant}>
        <WordCloud words={words} variant={variant} />
      </Frame>
      <p className="text-sm text-dark-text">
        届いた「！」{exclamations.length}件、言葉{words.length}語
        <button
          type="button"
          className="ms-3 rounded border px-2"
          onClick={() => setRunning((value) => !value)}
        >
          {running ? "止める" : "再開する"}
        </button>
      </p>
    </div>
  );
}

export const LiveUpdates: Story = {
  args: { words: [] },
  parameters: { frame: false },
  render: ({ variant }) => <LiveWordCloud nextText={pickText} variant={variant} />,
};

// 届いた件数を入れて、どれも違う言葉にする
function nextDifferentText(arrived: number): string {
  return `comment${arrived}`;
}

// どれも違う言葉が届き続ける。件数がすべて1件でも、新しく届いた言葉に入れ替わる
export const LiveAllDifferent: Story = {
  args: { words: [] },
  parameters: { frame: false },
  render: ({ variant }) => <LiveWordCloud nextText={nextDifferentText} variant={variant} />,
};
