import type { ExclamationKindId } from "@shared/exclamation-kinds";
import { SAMPLE_SLIDES } from "./story-slides";
import { selectViewingSlide, returnToLatest, type SlideFollowState } from "./slide-follow";
import type { Exclamation } from "@shared/exclamation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import { CommentSlideReel, type CommentSlideReelProps } from "./CommentSlideReel";
import { KindBar } from "./KindBar";
import { ReturnToLatestButton } from "./ReturnToLatestButton";
import { useExclamationBubbles } from "./useExclamationBubbles";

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
};

function InteractiveReel({
  initialViewingSlide,
  presenterSlide,
  hasUpdate: initialHasUpdate,
  onBackgroundPress,
}: ReelStoryProps) {
  const [follow, setFollow] = useState<SlideFollowState>({
    viewingSlide: initialViewingSlide,
    presenterSlide,
    hasUpdate: initialHasUpdate,
  });
  const viewingSlide = follow.viewingSlide ?? initialViewingSlide;
  const [selectedKindId, setSelectedKindId] = useState<ExclamationKindId>("wa");
  const bubbles = useExclamationBubbles(viewingSlide);
  const showReturn = viewingSlide !== presenterSlide;

  return (
    <div
      role="presentation"
      onClick={bubbles.state.pinnedId === null ? undefined : () => bubbles.pin(null)}
      className="h-dvh w-full"
    >
      <CommentSlideReel
        slides={SAMPLE_SLIDES}
        viewingSlide={viewingSlide}
        presenterSlide={presenterSlide}
        exclamations={SAMPLE_EXCLAMATIONS}
        bubbles={bubbles}
        onViewingSlideChange={(next) => setFollow((prev) => selectViewingSlide(prev, next))}
        onBackgroundPress={(point, slide) => {
          if (bubbles.state.pinnedId === null) onBackgroundPress(point, slide);
        }}
        footerGap={12}
        footerHeight={82}
        footer={<KindBar selectedId={selectedKindId} onSelect={setSelectedKindId} />}
        footerAction={
          showReturn ? (
            <ReturnToLatestButton
              hasUpdate={follow.hasUpdate}
              onClick={() => setFollow(returnToLatest)}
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
