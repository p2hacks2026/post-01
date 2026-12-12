import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { ReturnToLatestButton } from "./ReturnToLatestButton";

test("更新がないとき「最新のスライドに戻る」だけを出す", () => {
  const html = renderToStaticMarkup(<ReturnToLatestButton hasUpdate={false} onClick={() => {}} />);
  expect(html).toContain("最新のスライドに戻る");
  expect(html).not.toContain("更新があります");
  expect(html).toContain('type="button"');
});

test("更新があるとき矢印と赤点を出し、更新の文言は読み上げにだけ使う", () => {
  const html = renderToStaticMarkup(<ReturnToLatestButton hasUpdate onClick={() => {}} />);
  expect(html).toContain("最新のスライドに戻る");
  expect(html).toContain("更新があります");
  expect(html).not.toContain(">更新があります<");
  expect(html).toContain("tabler-icon-arrow-down");
  expect(html).toContain("bg-primary");
});
