import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { ProjectionScreen } from "./ProjectionScreen";
import landscapeSlide from "./landscape-slide.webp";
import portraitSlide from "./portrait-slide.webp";

const meta = {
  component: ProjectionScreen,
  parameters: { layout: "fullscreen" },
  args: { onSlideKey: fn() },
} satisfies Meta<typeof ProjectionScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Preparing: Story = {
  args: { state: "preparing", joinUrl: "https://example.com/join/ABC-DEF", joinCode: "abcdef" },
};

// 幅を取る文字の参加コードと、長い URL でも、画面からはみ出さない
export const PreparingWithWideCode: Story = {
  args: {
    state: "preparing",
    joinUrl: "https://pr-206-prex.fnova.workers.dev/join/WWW-MMM",
    joinCode: "WWWMMM",
  },
};

export const Presenting: Story = {
  args: { state: "presenting", imageUrl: landscapeSlide, exclamations: [] },
};

// 位置と種類は、Figma のフレーム「発表画面に映る画面_スライド上の「！」」（スライドは 1440×808）の点の中心に合わせてある
export const WithExclamations: Story = {
  args: {
    state: "presenting",
    imageUrl: landscapeSlide,
    exclamations: [
      { id: "1", kind: "wa", position: { x: 980 / 1440, y: 244 / 808 } },
      { id: "2", kind: "naruhodo", position: { x: 420 / 1440, y: 544 / 808 } },
      { id: "3", kind: "atsui", position: { x: 800 / 1440, y: 674 / 808 } },
    ],
  },
};

// 6種類それぞれのアニメーションと、種類ごとに高さを変えた名前
export const AllKinds: Story = {
  args: {
    state: "presenting",
    imageUrl: landscapeSlide,
    exclamations: (["wa", "atsui", "omoshiroi", "naruhodo", "naichau", "kininaru"] as const).map(
      (kind, i) => ({ id: kind, kind, position: { x: (i + 1) / 7, y: 0.6 } }),
    ),
  },
};

// 端の近くに置かれた「！」も点は置かれた位置に出し、名前だけを画像の内側に寄せる。キャラクターは端で切れてよい
export const ExclamationsNearEdges: Story = {
  args: {
    state: "presenting",
    imageUrl: portraitSlide,
    exclamations: [
      { id: "1", kind: "omoshiroi", position: { x: 0, y: 0 } },
      { id: "2", kind: "kininaru", position: { x: 1, y: 0.5 } },
      { id: "3", kind: "naichau", position: { x: 1, y: 1 } },
    ],
  },
};

export const Ended: Story = {
  args: { state: "ended" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { name: "発表は終了しました" })).toBeVisible();
    await expect(canvas.queryByRole("img", { name: "発表スライド" })).not.toBeInTheDocument();
  },
};

function ResumeHarness({ onSlideKey }: { onSlideKey: () => void }) {
  const [resumed, setResumed] = useState(false);
  return (
    <>
      <ProjectionScreen
        {...(resumed
          ? { state: "presenting", imageUrl: landscapeSlide, exclamations: [] }
          : { state: "ended" })}
        onSlideKey={onSlideKey}
      />
      <button type="button" className="fixed top-0 left-0 z-10" onClick={() => setResumed(true)}>
        発表を再開する
      </button>
    </>
  );
}

// 終了後に発表が再開されると、「発表は終了しました」から発表中のスライドに切り替わる
export const EndedThenResumed: Story = {
  args: { state: "ended" },
  render: ({ onSlideKey }) => <ResumeHarness onSlideKey={onSlideKey} />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("heading", { name: "発表は終了しました" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "発表を再開する" }));
    await expect(await canvas.findByRole("img", { name: "発表スライド" })).toBeVisible();
    await expect(
      canvas.queryByRole("heading", { name: "発表は終了しました" }),
    ).not.toBeInTheDocument();
  },
};
