import type { Exclamation } from "@shared/exclamation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import { CommentSlideReel, type CommentSlideReelProps } from "./CommentSlideReel";
import { KindBar } from "./KindBar";
import { ReturnToLatestButton } from "./ReturnToLatestButton";
import slideImageUrl from "./slide-sample.svg";
import { useExclamationBubbles } from "./useExclamationBubbles";

function makeSampleSlideDataUrl(label: string, accent: string) {
  const svg = `<svg width="1920" height="1080" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="1920" height="1080" fill="#F0F0F0"/>
    <rect x="120" y="100" width="220" height="56" rx="14" fill="${accent}"/>
    <text x="230" y="139" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="30" font-weight="700">${label}</text>
    <rect x="461" y="388" width="60" height="336" fill="#A8A8A8"/>
    <rect x="547" y="421" width="60" height="303" fill="#A8A8A8"/>
    <rect x="632" y="493" width="60" height="231" fill="#A8A8A8"/>
    <rect x="717" y="610" width="60" height="114" fill="#A8A8A8"/>
    <rect x="802" y="640" width="60" height="84" fill="#A8A8A8"/>
    <rect x="887" y="703" width="60" height="21" fill="#A8A8A8"/>
    <rect x="1087" y="388" width="490" height="71" rx="20" fill="#C6C6C6"/>
    <rect x="1087" y="480" width="305" height="30" rx="15" fill="${accent}"/>
    <rect x="1087" y="594" width="490" height="71" rx="20" fill="#C6C6C6"/>
    <rect x="1087" y="686" width="305" height="30" rx="15" fill="${accent}"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const SAMPLE_SLIDES = [
  { slideNumber: 1, imageUrl: makeSampleSlideDataUrl("Slide 1", "#67DD30") },
  { slideNumber: 2, imageUrl: slideImageUrl },
  { slideNumber: 3, imageUrl: makeSampleSlideDataUrl("Slide 3", "#FF2D42") },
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
