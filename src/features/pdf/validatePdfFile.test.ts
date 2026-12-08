import { expect, test } from "vitest";
import { PDF_MAX_BYTES } from "../../../shared/limits";
import { validatePdfFile } from "./validatePdfFile";

function fileOf(content: string, size: number) {
  const blob = new Blob([content]);
  return { size, slice: blob.slice.bind(blob) };
}

test("上限ちょうどの PDF は受け付ける", async () => {
  expect(await validatePdfFile(fileOf("%PDF-1.7", PDF_MAX_BYTES))).toBeNull();
});

test("上限を1バイト超えた PDF は too-large を返す", async () => {
  expect(await validatePdfFile(fileOf("%PDF-1.7", PDF_MAX_BYTES + 1))).toBe("too-large");
});

test("先頭が %PDF- でないファイルは not-pdf を返す", async () => {
  expect(await validatePdfFile(fileOf("\u0089PNG", 4))).toBe("not-pdf");
});

test("空のファイルは not-pdf を返す", async () => {
  expect(await validatePdfFile(fileOf("", 0))).toBe("not-pdf");
});

test("上限を超えた PDF 以外のファイルは not-pdf を返す", async () => {
  expect(await validatePdfFile(fileOf("ftypmp42", PDF_MAX_BYTES + 1))).toBe("not-pdf");
});
