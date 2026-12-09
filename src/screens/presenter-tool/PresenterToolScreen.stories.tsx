import type { Meta, StoryObj } from "@storybook/react-vite";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import { EXCLAMATION_KINDS } from "./mock-exclamation-kinds";
import { type PresenterToolExclamation, PresenterToolScreen } from "./PresenterToolScreen";

function slideImageUrl(slideNumber: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="white"/><text x="800" y="500" font-size="200" text-anchor="middle" fill="#c4c4c4">${slideNumber}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const slides = Array.from({ length: 16 }, (_, index) => ({
  imageUrl: slideImageUrl(index + 1),
  script: `${index + 1} 枚目の台本です。例えば、小さくなる日本で日本の高齢者率は上がり続け、人口に占める割合は3割近くなっています。\n大切な人と突然話せなくなる"もしも"は、誰にでも訪れうる問題になっています。`,
}));

const exclamations: PresenterToolExclamation[] = [
  {
    id: "1",
    kind: "naruhodo",
    username: "おじさん",
    text: "可愛くなれて嬉しいナ😍",
    time: "00:10",
  },
  { id: "2", kind: "wa", username: null, text: "ガチで何を言っているの？？？", time: "00:12" },
  { id: "3", kind: "wa", username: "びっくりくん", text: "プロセの完成度ではない", time: "00:12" },
];

const meta = {
  component: PresenterToolScreen,
  parameters: { layout: "fullscreen" },
  args: {
    slides,
    currentSlide: 4,
    exclamations,
    timer: { state: "running", elapsedTime: "00:12" },
    joinUrl: "https://example.com/join/ABC123",
    errorMessage: null,
    onPreviousSlide: fn(),
    onNextSlide: fn(),
    onStartTimer: fn(),
    onResetTimer: fn(),
  },
  // 前後のボタンとキーでスライドが切り替わるのを確かめられるよう、currentSlide を書き換える
  render: function Render(args) {
    const [, updateArgs] = useArgs<typeof args>();
    return (
      <PresenterToolScreen
        {...args}
        onPreviousSlide={() => {
          args.onPreviousSlide();
          updateArgs({ currentSlide: args.currentSlide - 1 });
        }}
        onNextSlide={() => {
          args.onNextSlide();
          updateArgs({ currentSlide: args.currentSlide + 1 });
        }}
      />
    );
  },
} satisfies Meta<typeof PresenterToolScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FirstSlide: Story = {
  args: { currentSlide: 1 },
};

export const LastSlide: Story = {
  args: { currentSlide: slides.length },
};

export const TimerNotStarted: Story = {
  args: { timer: { state: "notStarted" } },
};

export const OperationFailed: Story = {
  args: { errorMessage: "スライドを切り替えられませんでした" },
};

export const NoExclamations: Story = {
  args: { exclamations: [] },
};

export const ManyExclamations: Story = {
  args: {
    exclamations: Array.from({ length: 30 }, (_, index) => ({
      id: String(index),
      kind: EXCLAMATION_KINDS[index % EXCLAMATION_KINDS.length]!.id,
      username: index % 4 === 0 ? null : `聴取者${index + 1}`,
      text: index % 5 === 0 ? null : `${index + 1} 件目の「！」の文章`,
      time: `00:${String(index).padStart(2, "0")}`,
    })),
  },
};
