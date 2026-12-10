import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KIND_IDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useState } from "react";
import { type CloudWord, countWords } from "./word-cloud";
import { WORD_CLOUD_LOOKS, WordCloud, type WordCloudLook } from "./WordCloud";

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
const FRAME_CLASS_NAMES = new Map<WordCloudLook, string>([
  [WORD_CLOUD_LOOKS.presenterTool, "h-66 max-w-118"],
  [WORD_CLOUD_LOOKS.review, "h-99.5 max-w-272"],
]);

function Frame({ look, children }: { look: WordCloudLook; children: ReactNode }) {
  return <div className={`w-full bg-dark-bg ${FRAME_CLASS_NAMES.get(look) ?? ""}`}>{children}</div>;
}

const meta = {
  component: WordCloud,
  args: { look: WORD_CLOUD_LOOKS.presenterTool },
  argTypes: {
    look: {
      options: Object.keys(WORD_CLOUD_LOOKS),
      mapping: WORD_CLOUD_LOOKS,
      control: { type: "radio" },
    },
  },
  decorators: [
    (Story, { args, parameters }) =>
      parameters.frame === false ? (
        <Story />
      ) : (
        <Frame look={args.look}>
          <Story />
        </Frame>
      ),
  ],
} satisfies Meta<typeof WordCloud>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { words: [] } };

export const Few: Story = {
  args: {
    words: countWords(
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

// 発表の始めのように、どの言葉も1件のとき
export const AllSameCount: Story = {
  args: {
    words: countWords(sampleExclamations(SAMPLE_TEXTS.slice(0, 12).map(([text]) => [text, 1]))),
  },
};

export const Many: Story = { args: { words: countWords(sampleExclamations(SAMPLE_TEXTS)) } };

export const ReviewFew: Story = { args: { ...Few.args, look: WORD_CLOUD_LOOKS.review } };

export const ReviewAllSameCount: Story = {
  args: { ...AllSameCount.args, look: WORD_CLOUD_LOOKS.review },
};

export const ReviewMany: Story = { args: { ...Many.args, look: WORD_CLOUD_LOOKS.review } };

// 件数が1件ずつ違う30語を2つの画面のカードに並べ、どちらも件数の多い言葉ほど大きく出ることを確かめる
function SizeOrderByLook({ words }: { words: readonly CloudWord[] }) {
  return (
    <div className="flex flex-col gap-4">
      {Object.values(WORD_CLOUD_LOOKS).map((look) => (
        <Frame key={look.minFontSize} look={look}>
          <WordCloud words={words} look={look} />
        </Frame>
      ))}
    </div>
  );
}

export const SizeOrderByScreen: Story = {
  args: {
    words: countWords(
      sampleExclamations(Array.from({ length: 30 }, (_, i) => [`No${30 - i}`, 30 - i])),
    ),
  },
  parameters: { frame: false },
  render: ({ words }) => <SizeOrderByLook words={words} />,
};

export const LongText: Story = {
  args: {
    words: countWords(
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
  look,
}: {
  nextText: (arrived: number) => string;
  look: WordCloudLook;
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

  const words = countWords(exclamations);

  return (
    <div className="flex flex-col gap-2">
      <Frame look={look}>
        <WordCloud words={words} look={look} />
      </Frame>
      <p className="text-sm">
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
  render: ({ look }) => <LiveWordCloud nextText={pickText} look={look} />,
};

// 日本語の文章は語に分かれて同じ語が重なるので、英数字だけの1語にして、どれも違う言葉にする
function nextDifferentText(arrived: number): string {
  return `comment${arrived}`;
}

// どれも違う言葉が届き続ける。件数がすべて1件でも、新しく届いた言葉に入れ替わる
export const LiveAllDifferent: Story = {
  args: { words: [] },
  parameters: { frame: false },
  render: ({ look }) => <LiveWordCloud nextText={nextDifferentText} look={look} />,
};
