import type { Exclamation } from "@shared/exclamation";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { CommentSlideStage } from "./CommentSlideStage";

const exclamation: Exclamation = {
  id: "a",
  slideNumber: 1,
  position: { x: 0.4, y: 0.5 },
  kind: "wa",
  text: "この視点はなかった",
  username: null,
  sentAt: 0,
};

function renderStage(bubbleHiddenAt: { x: number; y: number } | null) {
  return renderToStaticMarkup(
    <CommentSlideStage
      slideNumber={1}
      slideImageUrl="slide.png"
      exclamations={[exclamation]}
      bubbles={{
        hoveredId: "a",
        pinnedId: null,
        setHovered: () => {},
        pin: () => {},
        unpin: () => {},
      }}
      bubbleHiddenAt={bubbleHiddenAt}
      onBackgroundPress={() => {}}
      onExclamationPress={() => {}}
      footer={null}
      footerGap={0}
      footerHeight={0}
    />,
  );
}

test("カーソルを乗せた点に文章を出す", () => {
  expect(renderStage(null)).toContain("この視点はなかった");
});

test("置いた直後の文章を出している位置の点には、文章を出さない", () => {
  expect(renderStage({ x: 0.4, y: 0.5 })).not.toContain("この視点はなかった");
});

test("置いた直後の文章と違う位置の点には、文章を出す", () => {
  expect(renderStage({ x: 0.1, y: 0.5 })).toContain("この視点はなかった");
});
