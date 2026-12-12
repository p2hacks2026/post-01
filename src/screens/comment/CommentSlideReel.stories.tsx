import type { Exclamation } from "@shared/exclamation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import currentSlideImageUrl from "../presenter-tool/stories/current-slide.webp";
import nextSlideImageUrl from "../presenter-tool/stories/next-slide.webp";
import { CommentSlideReel, type CommentSlideReelProps } from "./CommentSlideReel";
import { KindBar } from "./KindBar";
import { ReturnToLatestButton } from "./ReturnToLatestButton";
import slideImageUrl from "./slide-sample.svg";
import { useExclamationBubbles } from "./useExclamationBubbles";

const SAMPLE_SLIDES = [
  { slideNumber: 1, imageUrl: nextSlideImageUrl },
  { slideNumber: 2, imageUrl: slideImageUrl },
  { slideNumber: 3, imageUrl: currentSlideImageUrl },
];

const SAMPLE_EXCLAMATIONS: Exclamation[] = [
  {
    id: "e1",
    slideNumber: 2,
    position: { x: 0.3, y: 0.42 },
    kind: "naruhodo",
    text: "わかりやすい！",
    username: "参加者A",
    sentAt: 0,
  },
  {
    id: "e2",
    slideNumber: 2,
    position: { x: 0.62, y: 0.56 },
    kind: "wa",
    text: "ここすごい",
    username: "参加者B",
    sentAt: 0,
  },
  {
    id: "e3",
    slideNumber: 3,
    position: { x: 0.45, y: 0.48 },
    kind: "atsui",
    text: null,
    username: null,
    sentAt: 0,
  },
];

type ReelStoryProps = {
  initialViewingSlide: number;
  presenterSlide: number;
  hasUpdate: boolean;
  onBackgroundPress: CommentSlideReelProps["onBackgroundPress"];
  onExclamationPress: CommentSlideReelProps["onExclamationPress"];
};

function InteractiveReel({
  initialViewingSlide,
  presenterSlide,
  hasUpdate: initialHasUpdate,
  onBackgroundPress,
  onExclamationPress,
}: ReelStoryProps) {
  const [viewingSlide, setViewingSlide] = useState(initialViewingSlide);
  const [hasUpdate, setHasUpdate] = useState(initialHasUpdate);
  const [selectedKindId, setSelectedKindId] = useState<
    "wa" | "atsui" | "omoshiroi" | "naruhodo" | "naichau" | "kininaru"
  >("wa");
  const bubbles = useExclamationBubbles(viewingSlide);
  const showReturn = viewingSlide !== presenterSlide;

  return (
    <div className="h-dvh w-full">
      <CommentSlideReel
        slides={SAMPLE_SLIDES}
        viewingSlide={viewingSlide}
        presenterSlide={presenterSlide}
        exclamations={SAMPLE_EXCLAMATIONS}
        bubbles={bubbles}
        onViewingSlideChange={(next) => {
          setViewingSlide(next);
          if (next === presenterSlide) setHasUpdate(false);
        }}
        onBackgroundPress={onBackgroundPress}
        onExclamationPress={onExclamationPress}
        footer={
          <KindBar selectedId={selectedKindId} onSelect={setSelectedKindId} disabled={false} />
        }
        footerAction={
          showReturn ? (
            <ReturnToLatestButton
              hasUpdate={hasUpdate}
              onClick={() => {
                setViewingSlide(presenterSlide);
                setHasUpdate(false);
              }}
            />
          ) : undefined
        }
      />
    </div>
  );
}

const meta = {
  component: InteractiveReel,
  parameters: { layout: "fullscreen" },
  args: {
    initialViewingSlide: 3,
    presenterSlide: 3,
    hasUpdate: false,
    onBackgroundPress: fn(),
    onExclamationPress: fn(),
  },
} satisfies Meta<typeof InteractiveReel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CurrentSlide: Story = {
  args: {
    initialViewingSlide: 2,
    presenterSlide: 2,
    hasUpdate: false,
  },
};

export const PastSlideWithUpdate: Story = {
  args: {
    initialViewingSlide: 2,
    presenterSlide: 3,
    hasUpdate: true,
  },
};

export const PastSlideWithoutUpdate: Story = {
  args: {
    initialViewingSlide: 2,
    presenterSlide: 3,
    hasUpdate: false,
  },
};
