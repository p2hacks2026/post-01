import { expect, test } from "vitest";
import { htmlFileName } from "./file-name";

test("発表名に .html を付ける", () => {
  expect(htmlFileName("P2HACKS2026 発表")).toBe("P2HACKS2026 発表.html");
});

test("発表名に .pdf が残っていても外さない", () => {
  expect(htmlFileName("slides.pdf")).toBe("slides.pdf.html");
});

test("ファイル名に使えない文字は _ に替える", () => {
  expect(htmlFileName('a/b\\c:d*e?f"g<h>i|j')).toBe("a_b_c_d_e_f_g_h_i_j.html");
});

test("途中の改行とタブは _ に替える", () => {
  expect(htmlFileName("1行目\n2行目\t3")).toBe("1行目_2行目_3.html");
});

test("前後の空白と改行は削る", () => {
  expect(htmlFileName("  発表 \n")).toBe("発表.html");
});

test("空白だけの発表名は、仮の名前にする", () => {
  expect(htmlFileName(" \n ")).toBe("presentation.html");
});
