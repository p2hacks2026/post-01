import { expect, test } from "vitest";
import { PDF_MAX_BYTES } from "../../../shared/limits";
import { validatePdfFile } from "./validatePdfFile";

function fileOf(content: string, size: number) {
  const blob = new Blob([content]);
  return { size, slice: blob.slice.bind(blob) };
}

test("大きさが上限ちょうどのとき null を返す", async () => {
  expect(await validatePdfFile(fileOf("%PDF-1.7", PDF_MAX_BYTES))).toBeNull();
});

test("大きさが上限を1バイト超えたとき too-large を返す", async () => {
  expect(await validatePdfFile(fileOf("%PDF-1.7", PDF_MAX_BYTES + 1))).toBe("too-large");
});

test("先頭が %PDF- でないとき not-pdf を返す", async () => {
  expect(await validatePdfFile(fileOf("\u0089PNG", 4))).toBe("not-pdf");
});

test("空のファイルのとき not-pdf を返す", async () => {
  expect(await validatePdfFile(fileOf("", 0))).toBe("not-pdf");
});

test("先頭が %PDF- でなく上限も超えているとき not-pdf を返す", async () => {
  expect(await validatePdfFile(fileOf("ftypmp42", PDF_MAX_BYTES + 1))).toBe("not-pdf");
});
