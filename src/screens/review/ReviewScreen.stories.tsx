import { EXCLAMATION_KIND_IDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { wholeTextWords } from "../../features/exclamation/stories/whole-text-words";
import { countWords } from "../../features/exclamation/word-cloud";
import { WordCloud } from "../../features/exclamation/WordCloud";
import { type ReviewExclamation, ReviewScreen, type ReviewSlide } from "./ReviewScreen";

const STARTED_AT = new Date(2026, 11, 13, 12, 45).getTime();
const ENDED_AT = new Date(2026, 11, 13, 12, 52).getTime();
const TIME_ORIGIN = STARTED_AT + 30_000;

const TEXTS = [
  "プロセの完成度ではない",
  "ガチで何を言っているの？？？",
  "可愛くなれて嬉しいナ😍",
  null,
  "この視点はなかった！",
  "スライドの右下の図がとても分かりやすくて、ここだけ何度も見返したくなりました。説明の順番も自然でした",
];
const USERNAMES = ["びっくりくん", "お兄さん", "おじさん", null];

// 本物のスライドの画像は R2 にある WebP。stories では番号を書いた SVG で代える
function slideImage(slideNumber: number) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#f1f1f1"/><text x="800" y="480" font-size="120" text-anchor="middle" fill="#4b4b4b">スライド ${slideNumber}</text></svg>`,
  )}`;
}

// 同じ引数からは同じ「！」を作る。1件目は起点より前に送った「！」にする。
// 文章のある「！」の3件に1件は位置なしにし、2件に1件にリアクションを付ける
function mockExclamations(slideNumber: number, count: number): ReviewExclamation[] {
  return Array.from({ length: count }, (_, index) => {
    const seed = slideNumber * 31 + index * 7;
    const text = TEXTS[seed % TEXTS.length] ?? null;
    return {
      id: `${slideNumber}-${index}`,
      slideNumber,
      position:
        text !== null && index % 3 === 2
          ? null
          : { x: ((seed * 13) % 90) / 100 + 0.05, y: ((seed * 29) % 80) / 100 + 0.1 },
      kind: EXCLAMATION_KIND_IDS[seed % EXCLAMATION_KIND_IDS.length] ?? "wa",
      text,
      username: USERNAMES[seed % USERNAMES.length] ?? null,
      sentAt: TIME_ORIGIN + (slideNumber - 1) * 45_000 + index * 4_000 - (index === 0 ? 40_000 : 0),
      reactionCounts:
        text !== null && index % 2 === 0
          ? { wa: (seed % 5) + 1, ...(seed % 3 === 0 ? { omoshiroi: 2 } : {}) }
          : {},
    };
  });
}

function mockSlides(exclamationCounts: readonly number[]): ReviewSlide[] {
  return exclamationCounts.map((count, index) => {
    const image = slideImage(index + 1);
    return {
      thumbnailUrl: image,
      imageUrl: image,
      exclamations: mockExclamations(index + 1, count),
    };
  });
}

function countByKind(slides: readonly ReviewSlide[]) {
  const counts = Object.fromEntries(EXCLAMATION_KIND_IDS.map((id) => [id, 0])) as Record<
    ExclamationKindId,
    number
  >;
  for (const exclamation of slides.flatMap((slide) => slide.exclamations)) {
    counts[exclamation.kind] += 1;
  }
  return counts;
}

function argsFor(exclamationCounts: readonly number[]) {
  const slides = mockSlides(exclamationCounts);
  const exclamations = slides.flatMap((slide) => slide.exclamations);
  return {
    view: "presenter" as const,
    presentationName: "P2HACKS2026",
    presenterName: "FUtureNova",
    startedAt: STARTED_AT,
    endedAt: ENDED_AT,
    slides,
    timeOrigin: TIME_ORIGIN,
    exclamationCounts: countByKind(slides),
    wordCloud: (
      <WordCloud words={countWords(exclamations, wholeTextWords(exclamations))} variant="review" />
    ),
    joinUrl: "https://example.com/join/ABC-DEF",
    onCopyJoinLinkFailed: fn(),
    exportHtmlStatus: { kind: "idle" } as const,
    onExportHtml: fn(),
    onResume: fn(),
  };
}

const meta = {
  component: ReviewScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ReviewScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NoExclamations: Story = { args: argsFor([0, 0, 0, 0]) };

export const FewExclamations: Story = { args: argsFor([3, 0, 2, 1, 0, 4]) };

export const ManyExclamations: Story = { args: argsFor(Array.from({ length: 12 }, () => 40)) };

export const ExportingHtml: Story = {
  args: { ...argsFor([3, 0, 2]), exportHtmlStatus: { kind: "exporting", done: 1, total: 3 } },
};

// 確認の見出しと説明を出し、進むと発表に戻る
export const ResumeConfirmation: Story = {
  args: argsFor([3, 0, 2]),
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    if (args.view !== "presenter") throw new Error("presenter view expected");
    await userEvent.click(canvas.getByRole("button", { name: "発表に戻る" }));
    const body = within(canvasElement.ownerDocument.body);
    const dialog = await body.findByRole("alertdialog", { name: "発表に戻りますか？" });
    await expect(dialog).toHaveAccessibleDescription("最後に出していたスライドから続けます");
    await expect(args.onResume).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "発表に戻る" }));
    await expect(args.onResume).toHaveBeenCalledOnce();
  },
};

// 終了した発表の参加リンクで開く表示
export const Audience: Story = {
  args: { ...argsFor([3, 0, 2, 1, 0, 4]), view: "audience" },
};
