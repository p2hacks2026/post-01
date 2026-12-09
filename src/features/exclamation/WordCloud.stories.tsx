import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KIND_IDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { countWords } from "./word-cloud";
import { WordCloud } from "./WordCloud";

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

const meta = {
  component: WordCloud,
  decorators: [
    (Story) => (
      <div className="h-66 w-full max-w-118 bg-dark-bg">
        <Story />
      </div>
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

export const Many: Story = { args: { words: countWords(sampleExclamations(SAMPLE_TEXTS)) } };
