import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { PresenterActions } from "./PresenterActions";

test("終了待ち中のとき「終了中」と無効化と opacity-70 を出す", () => {
  const html = renderToStaticMarkup(
    <PresenterActions
      joinUrl="https://example.com/join/abc123"
      ending
      onOpenDisplay={() => {}}
      onCopyJoinLinkFailed={() => {}}
      onResetTimer={() => {}}
      onPrepare={() => {}}
      onEnd={() => {}}
      onOverlayChange={() => {}}
    />,
  );
  expect(html).toContain("終了中");
  expect(html).toContain('disabled=""');
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain("bg-primary");
  expect(html).toContain("disabled:opacity-70");
  expect(html).not.toContain("disabled:opacity-50");
});
