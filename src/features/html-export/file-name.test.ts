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
