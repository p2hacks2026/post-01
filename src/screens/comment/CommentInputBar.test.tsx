import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { CommentInputBar } from "./CommentInputBar";

test("空のときプレースホルダーと選択中キャラクター画像と無効な赤丸送信ボタンを出す", () => {
  const html = renderToStaticMarkup(
    <CommentInputBar kindId="wa" value="" onChange={() => {}} onSubmit={() => {}} />,
  );
  expect(html).toContain('placeholder="コメントを入力"');
  expect(html).toContain('maxLength="100"');
  expect(html).toContain("<img");
  expect(html).toContain("bg-primary");
  expect(html).toContain('aria-label="送信"');
  expect(html).toContain('disabled=""');
  // キャラクターアイコン自体はボタンにしない（押しても何も起きない）
  expect(html.match(/<button/g)).toHaveLength(1);
});

test("文字があるとき送信ボタンが有効になり、空白だけのときは無効のままになる", () => {
  const withText = renderToStaticMarkup(
    <CommentInputBar kindId="atsui" value="すごい！" onChange={() => {}} onSubmit={() => {}} />,
  );
  expect(withText).not.toContain('disabled=""');

  const onlySpaces = renderToStaticMarkup(
    <CommentInputBar kindId="atsui" value="   " onChange={() => {}} onSubmit={() => {}} />,
  );
  expect(onlySpaces).toContain('disabled=""');
});

test("送信中は readOnly と aria-busy を付け、失敗時はエラーメッセージを出す", () => {
  const sendingHtml = renderToStaticMarkup(
    <CommentInputBar kindId="wa" value="送信中" onChange={() => {}} onSubmit={() => {}} sending />,
  );
  expect(sendingHtml).toContain('readOnly=""');
  expect(sendingHtml).toContain('aria-busy="true"');
  expect(sendingHtml).not.toContain("送信に失敗しました");

  const failedHtml = renderToStaticMarkup(
    <CommentInputBar kindId="wa" value="失敗" onChange={() => {}} onSubmit={() => {}} failed />,
  );
  expect(failedHtml).toContain('role="alert"');
  expect(failedHtml).toContain("送信に失敗しました");
});
