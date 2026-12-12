import type { Exclamation } from "@shared/exclamation";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { cursorDraftPosition } from "./comment-state";
import { CommentSlideStage } from "./CommentSlideStage";
import { CursorDraftPreview } from "./CursorDraftPreview";
import { createPositionedBubbleState } from "./positioned-bubble-state";
import type { ExclamationBubbles } from "./useExclamationBubbles";

const SAMPLE_EXCLAMATIONS: Exclamation[] = [
  {
    id: "comment-dot",
    slideNumber: 1,
    position: { x: 0.35, y: 0.45 },
    kind: "wa",
    text: "この視点はなかった！",
    username: "test1",
    sentAt: 0,
  },
  {
    id: "reaction-dot",
    slideNumber: 1,
    position: { x: 0.65, y: 0.55 },
    kind: "naruhodo",
    text: null,
    username: null,
    sentAt: 0,
  },
];

function bubblesWith(hoveredId: string | null): ExclamationBubbles {
  const base = createPositionedBubbleState(1);
  return {
    state: { ...base, hoveredDotId: hoveredId },
    hoveredId,
    isBubbleVisible: (id) => id === hoveredId,
    isAutoShown: () => false,
    isDotHighlighted: () => false,
    isCommentHighlighted: (id) => id === hoveredId,
    setDotHovered: () => {},
    setCommentHovered: () => {},
    notifyArrived: () => {},
  };
}

function renderStage(hoveredId: string | null, cursorPosition: { x: number; y: number } | null) {
  const bubbles = bubblesWith(hoveredId);
  const previewPosition = cursorDraftPosition(cursorPosition, bubbles.hoveredId);
  return renderToStaticMarkup(
    <CommentSlideStage
      slideNumber={1}
      slideImageUrl="/slide-1.webp"
      exclamations={SAMPLE_EXCLAMATIONS}
      bubbles={bubbles}
      animations={[]}
      onBackgroundPress={() => {}}
      footer={<div />}
      footerGap={12}
      footerHeight={82}
    >
      {previewPosition !== null && (
        <CursorDraftPreview position={previewPosition} kindId="atsui" text="入力中のコメント" />
      )}
    </CommentSlideStage>,
  );
}

test("スライド上の何もない場所にカーソルがあるときはカーソル追従プレビューを出す", () => {
  const html = renderStage(null, { x: 0.2, y: 0.3 });
  expect(html).toContain('aria-label="ワァ！"');
  expect(html).toContain('aria-label="ナルホド！"');
  expect(html).toContain("transform:translate3d(20%, 30%, 0)");
  expect(html).toContain("入力中のコメント");
  expect(html).not.toContain("この視点はなかった！");
});

test("位置つきコメントの点にホバー中は吹き出しを出し、カーソル追従プレビューを出さない", () => {
  const html = renderStage("comment-dot", { x: 0.35, y: 0.45 });
  expect(html).toContain("この視点はなかった！");
  expect(html).not.toContain("transform:translate3d");
  expect(html).not.toContain("入力中のコメント");
});

test("文章なしリアクションの点にホバー中もカーソル追従プレビューを出さない", () => {
  const html = renderStage("reaction-dot", { x: 0.65, y: 0.55 });
  expect(html).not.toContain("transform:translate3d");
  expect(html).not.toContain("入力中のコメント");
});

function renderHoveredComment(bubbleHiddenAt: { x: number; y: number } | null) {
  return renderToStaticMarkup(
    <CommentSlideStage
      slideNumber={1}
      slideImageUrl="/slide-1.webp"
      exclamations={SAMPLE_EXCLAMATIONS}
      bubbles={bubblesWith("comment-dot")}
      animations={[]}
      bubbleHiddenAt={bubbleHiddenAt}
      onBackgroundPress={() => {}}
      footer={<div />}
      footerGap={12}
      footerHeight={82}
    />,
  );
}

test("置いた直後の文章を出している位置の点には、文章を出さない", () => {
  expect(renderHoveredComment({ x: 0.35, y: 0.45 })).not.toContain("この視点はなかった！");
});

test("置いた直後の文章と違う位置の点には、文章を出す", () => {
  expect(renderHoveredComment({ x: 0.1, y: 0.5 })).toContain("この視点はなかった！");
});
