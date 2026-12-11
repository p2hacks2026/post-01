import { expect, test } from "vitest";
import { htmlFileName } from "./file-name";

const STARTED_AT = new Date(2026, 11, 13, 12, 45).getTime();

test("サービス名、発表名、発表の日を _ でつなぎ、.html を付ける", () => {
  expect(htmlFileName("P2HACKS2026 発表", STARTED_AT)).toBe(
    "Premote_P2HACKS2026 発表_2026-12-13.html",
  );
});

test("月と日が1桁のときは0を付けて2桁にする", () => {
  expect(htmlFileName("発表", new Date(2027, 0, 5, 9, 0).getTime())).toBe(
    "Premote_発表_2027-01-05.html",
  );
});

test("発表名に .pdf が残っていても外さない", () => {
  expect(htmlFileName("slides.pdf", STARTED_AT)).toBe("Premote_slides.pdf_2026-12-13.html");
});

test("ファイル名に使えない文字は _ に替える", () => {
  expect(htmlFileName('a/b\\c:d*e?f"g<h>i|j', STARTED_AT)).toBe(
    "Premote_a_b_c_d_e_f_g_h_i_j_2026-12-13.html",
  );
});

test("途中の改行とタブは _ に替える", () => {
  expect(htmlFileName("1行目\n2行目\t3", STARTED_AT)).toBe("Premote_1行目_2行目_3_2026-12-13.html");
});

test("前後の空白と改行は削る", () => {
  expect(htmlFileName("  発表 \n", STARTED_AT)).toBe("Premote_発表_2026-12-13.html");
});

test("空白だけの発表名は、発表名の部分を飛ばす", () => {
  expect(htmlFileName(" \n ", STARTED_AT)).toBe("Premote_2026-12-13.html");
});

const byteLength = (text: string) => new TextEncoder().encode(text).length;

test("長い発表名は、ファイル名が255バイトに収まるまで発表名を切り、日付は残す", () => {
  const fileName = htmlFileName("あ".repeat(100), STARTED_AT);
  // 「Premote_」と「_2026-12-13.html」の24バイトを除いた231バイトに、3バイトの文字が77文字入る
  expect(fileName).toBe(`Premote_${"あ".repeat(77)}_2026-12-13.html`);
  expect(byteLength(fileName)).toBe(255);
});

test("発表名を切るときは、2つの UTF-16 の単位でできた文字を途中で割らない", () => {
  const fileName = htmlFileName("😀".repeat(100), STARTED_AT);
  // 4バイトの文字は231バイトに57文字入る
  expect(fileName).toBe(`Premote_${"😀".repeat(57)}_2026-12-13.html`);
  expect(fileName).not.toContain("�");
});

test("切ったあとの末尾の空白は削る", () => {
  expect(htmlFileName(`${"あ".repeat(76)} い`, STARTED_AT)).toBe(
    `Premote_${"あ".repeat(76)}_2026-12-13.html`,
  );
});
