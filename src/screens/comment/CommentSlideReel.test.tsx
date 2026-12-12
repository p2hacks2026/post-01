import type { Exclamation } from "@shared/exclamation";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { CommentSlideReel } from "./CommentSlideReel";
import { ReturnToLatestButton } from "./ReturnToLatestButton";

const dummyBubbles = {
  hoveredId: null,
  pinnedId: null,
  setHovered: () => {},
  pin: () => {},
  unpin: () => {},
};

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
      bubbles={dummyBubbles}
      onViewingSlideChange={() => {}}
      onBackgroundPress={() => {}}
      onExclamationPress={() => {}}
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
      bubbles={dummyBubbles}
      onViewingSlideChange={() => {}}
      onBackgroundPress={() => {}}
      onExclamationPress={() => {}}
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

test("縦スクロール領域に snap-y snap-proximity と固定の上下マスクが付き、各スライド個別の暗幕は付かない", () => {
  const html = renderToStaticMarkup(
    <CommentSlideReel
      slides={slides}
      viewingSlide={2}
      presenterSlide={3}
      exclamations={exclamations}
      bubbles={dummyBubbles}
      onViewingSlideChange={() => {}}
      onBackgroundPress={() => {}}
      onExclamationPress={() => {}}
      footer={<div>種類のバー</div>}
    />,
  );

  expect(html).toContain("snap-y snap-proximity");
  expect(html).toContain("snap-center");
  expect(html).toContain("width:var(--comment-slide-width);height:var(--comment-slide-height)");
  expect(html).toContain("mask-image:linear-gradient(to bottom");
  expect(html).not.toContain("background-image:linear-gradient");
});
