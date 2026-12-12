import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { RecentExclamations } from "./RecentExclamations";

test("文章のない「！」が 0 件のときは横レーンを出さない", () => {
  const html = renderToStaticMarkup(
    <RecentExclamations items={[]} textlessItems={[]} loading={false} />,
  );
  expect(html).not.toContain('aria-label="文章のない「！」の新着"');
  expect(html).toContain("「！」はまだありません");
});

test("読み込み中は文章のない「！」があっても横レーンを出さない", () => {
  const html = renderToStaticMarkup(
    <RecentExclamations
      items={[]}
      textlessItems={[{ id: "k1", kind: "kininaru", count: 3 }]}
      loading
    />,
  );
  expect(html).not.toContain('aria-label="文章のない「！」の新着"');
  expect(html).toContain('aria-label="「！」を読み込み中"');
});

test("文章付きコメントが 0 件でも文章のない「！」があれば横レーンと空表示の両方を出す", () => {
  const html = renderToStaticMarkup(
    <RecentExclamations
      items={[]}
      textlessItems={[
        { id: "k1", kind: "kininaru", count: 3 },
        { id: "o1", kind: "omoshiroi", count: 1 },
        { id: "w1", kind: "wa", count: 2 },
      ]}
      loading={false}
    />,
  );
  expect(html).toContain('aria-label="文章のない「！」の新着"');
  expect(html).toContain("「！」はまだありません");
  // 先頭は種類名と件数付きのピル（最小幅 112px、commentTextColor）
  expect(html).toContain("min-w-[112px]");
  expect(html).toContain("color:#d283e9");
  expect(html).toContain(">キニナル！<");
  expect(html).toContain(">×3<");
  // 2件目以降は種類名を出さずアイコンと件数（count > 1 のみ）
  expect(html).not.toContain(">オモシロイ！<");
  expect(html).not.toContain(">ワァ！<");
  expect(html).toContain(">×2<");
  expect(html).toContain('alt="キニナル！ ×3"');
  expect(html).toContain('alt="オモシロイ！"');
  expect(html).toContain('alt="ワァ！ ×2"');
});
