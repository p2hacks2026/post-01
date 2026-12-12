import { cursorDraftPosition } from "./comment-state";
import { CursorDraftPreview } from "./CursorDraftPreview";
import type { ExclamationBubbles } from "./useExclamationBubbles";
import type { Exclamation } from "@shared/exclamation";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { createPositionedBubbleState } from "./positioned-bubble-state";
import { CommentSlideReel } from "./CommentSlideReel";
import { ReturnToLatestButton } from "./ReturnToLatestButton";

const slides = [
  { slideNumber: 1, imageUrl: "/slides/1.webp" },
  { slideNumber: 2, imageUrl: "/slides/2.webp" },
  { slideNumber: 3, imageUrl: "/slides/3.webp" },
];

const exclamations: Exclamation[] = [
  {
    id: "e1",
    slideNumber: 2,
    position: { x: 0.3, y: 0.4 },
    kind: "naruhodo",
    text: "なるほど",
    username: null,
    sentAt: 0,
  },
  {
    id: "e2",
    slideNumber: 3,
    position: { x: 0.7, y: 0.5 },
    kind: "wa",
    text: null,
    username: null,
    sentAt: 0,
  },
  {
    id: "e3",
    slideNumber: 2,
    position: null,
    kind: "atsui",
    text: "位置なしコメント",
    username: null,
    sentAt: 0,
  },
];

test("発表者が出したスライドをすべて縦に並べ、発表者の現在スライドに赤枠と「現在のスライド」ラベルを付ける", () => {
  const html = renderToStaticMarkup(
    <CommentSlideReel
      slides={slides}
      viewingSlide={3}
      presenterSlide={3}
      exclamations={exclamations}
      bubbles={bubblesWith(null)}
      animations={[]}
      onViewingSlideChange={() => {}}
      onBackgroundPress={() => {}}
      footerGap={12}
      footerHeight={82}
      footer={<div>種類のバー</div>}
    />,
  );

  expect(html).toContain("1 枚目のスライド");
  expect(html).toContain("2 枚目のスライド");
  expect(html).toContain("3 枚目のスライド");
  expect(html).toContain("現在のスライド");
  expect(html).toContain('data-slide-number="3" data-current-slide="true"');
  expect(html).not.toContain('data-slide-number="2" data-current-slide="true"');
  // 位置つきリアクションは表示され、位置なしコメントはスライド上に出さない
  expect(html).toContain('aria-label="ナルホド！"');
  expect(html).toContain('aria-label="ワァ！"');
  expect(html).not.toContain('aria-label="アツイ！"');
});

test("前のスライドに戻っているとき、下の現在スライドにラベルを残しつつ種類のバーの右に戻るボタンを出せる", () => {
  const html = renderToStaticMarkup(
    <CommentSlideReel
      slides={slides}
      viewingSlide={2}
      presenterSlide={3}
      exclamations={exclamations}
      bubbles={bubblesWith(null)}
      animations={[]}
      onViewingSlideChange={() => {}}
      onBackgroundPress={() => {}}
      footerGap={12}
      footerHeight={82}
      footer={<div>種類のバー</div>}
      footerAction={<ReturnToLatestButton hasUpdate onClick={() => {}} />}
    />,
  );

  expect(html).toContain('data-viewing-slide="2"');
  expect(html).toContain('data-presenter-slide="3"');
  expect(html).toContain("現在のスライド");
  expect(html).toContain("最新のスライドに戻る");
  expect(html).toContain("更新があります");
});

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
    <CommentSlideReel
      viewingSlide={1}
      presenterSlide={1}
      slides={slides}
      onViewingSlideChange={() => {}}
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
    </CommentSlideReel>,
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
    <CommentSlideReel
      viewingSlide={1}
      presenterSlide={1}
      slides={slides}
      onViewingSlideChange={() => {}}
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
