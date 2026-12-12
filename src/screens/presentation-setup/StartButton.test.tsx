import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { StartButton } from "./StartButton";

test("開始待ち中のとき「開始中」と無効化と opacity-70 を出す", () => {
  const html = renderToStaticMarkup(
    <StartButton started={false} disabled={false} starting onStart={() => {}} />,
  );
  expect(html).toContain("開始中");
  expect(html).not.toContain("発表を開始");
  expect(html).toContain('disabled=""');
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain("disabled:aria-busy:opacity-70");
});

test("発表に戻る待ち中のときも「開始中」に揃え、無効化と opacity-70 を出す", () => {
  const html = renderToStaticMarkup(
    <StartButton started disabled={false} starting onStart={() => {}} />,
  );
  expect(html).toContain("開始中");
  expect(html).not.toContain("戻り中");
  expect(html).not.toContain("発表に戻る");
  expect(html).toContain('disabled=""');
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain("disabled:aria-busy:opacity-70");
});

test("通常時は開始前なら「発表を開始」、一度開始した発表なら「発表に戻る」を出す", () => {
  const beforeStart = renderToStaticMarkup(
    <StartButton started={false} disabled={false} starting={false} onStart={() => {}} />,
  );
  expect(beforeStart).toContain("発表を開始");
  expect(beforeStart).not.toContain('aria-busy="true"');

  const resume = renderToStaticMarkup(
    <StartButton started disabled={false} starting={false} onStart={() => {}} />,
  );
  expect(resume).toContain("発表に戻る");
  expect(resume).not.toContain('aria-busy="true"');
});
