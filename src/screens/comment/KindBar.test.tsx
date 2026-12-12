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

test.each([
  { selectedId: "wa", translate: "0% 0", corner: "rounded-bl-[20px]" },
  { selectedId: "naruhodo", translate: "300% 0", corner: "rounded-[5px]" },
  { selectedId: "kininaru", translate: "500% 0", corner: "rounded-br-[20px]" },
] as const)(
  "選択中の板は $selectedId の場所にあり、両端ではバーの角に合わせた丸みになる",
  ({ selectedId, translate, corner }) => {
    const html = renderToStaticMarkup(<KindBar selectedId={selectedId} onSelect={() => {}} />);

    const plate = html.match(
      /<span aria-hidden="true" class="([^"]*bg-base-bg[^"]*)" style="([^"]*)"/,
    );
    expect(plate?.[1]).toContain(corner);
    expect(plate?.[2]).toContain(`translate:${translate}`);
  },
);
