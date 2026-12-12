import { getExclamationKind } from "@shared/exclamation-kinds";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { CommentInputBar } from "./CommentInputBar";

test("空のときプレースホルダーと選択中キャラクター画像と #4a4a52 の無効送信ボタンを出す", () => {
  const html = renderToStaticMarkup(
    <CommentInputBar kindId="wa" value="" onChange={() => {}} onSubmit={() => {}} />,
  );
  expect(html).toContain('placeholder="コメントを入力"');
  expect(html).toContain('maxLength="100"');
  expect(html).toContain("<img");
  expect(html).toContain("size-7");
  expect(html).toContain("bg-[#4a4a52]");
  expect(html).toContain("tabler-icon-send");
  expect(html).toContain('aria-label="送信"');
  expect(html).toContain('disabled=""');
  // キャラクターアイコン自体はボタンにしない（押しても何も起きない）
  expect(html.match(/<button/g)).toHaveLength(1);
});

test("文字があるとき送信ボタンは選択中の種類の色になり、明るい種類では暗いアイコン・それ以外は白アイコンになる", () => {
  for (const kindId of ["wa", "atsui", "naichau", "kininaru"] as const) {
    const html = renderToStaticMarkup(
      <CommentInputBar kindId={kindId} value="すごい！" onChange={() => {}} onSubmit={() => {}} />,
    );
    expect(html).not.toContain('disabled=""');
    expect(html).toContain(getExclamationKind(kindId).color);
    expect(html).toContain("text-white");
  }

  for (const kindId of ["naruhodo", "omoshiroi"] as const) {
    const html = renderToStaticMarkup(
      <CommentInputBar
        kindId={kindId}
        value="なるほど！"
        onChange={() => {}}
        onSubmit={() => {}}
      />,
    );
    expect(html).not.toContain('disabled=""');
    expect(html).toContain(getExclamationKind(kindId).color);
    expect(html).toContain("text-dark-bg");
    expect(html).not.toContain("text-white");
  }

  const onlySpaces = renderToStaticMarkup(
    <CommentInputBar kindId="atsui" value="   " onChange={() => {}} onSubmit={() => {}} />,
  );
  expect(onlySpaces).toContain('disabled=""');
  expect(onlySpaces).toContain("bg-[#4a4a52]");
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
