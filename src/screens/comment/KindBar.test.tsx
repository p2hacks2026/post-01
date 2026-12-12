import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { KindBar } from "./KindBar";

test("種類のバーは Figma 仕様書の順で 1〜6 の数字キー番号と選択状態を出している", () => {
  const html = renderToStaticMarkup(<KindBar selectedId="wa" onSelect={() => {}} />);

  const labels = [...html.matchAll(/aria-label="([^"]+)"/g)].map((match) => match[1]);
  expect(labels).toEqual([
    "ワァ！",
    "アツイ！",
    "オモシロイ！",
    "ナルホド！",
    "ナイチャウ！",
    "キニナル！",
  ]);

  const shortcuts = [...html.matchAll(/aria-keyshortcuts="([^"]+)"/g)].map((match) => match[1]);
  expect(shortcuts).toEqual(["1", "2", "3", "4", "5", "6"]);
  expect(html).toContain('aria-pressed="true"');
});
