import { PDF_MAX_BYTES } from "../../../shared/limits";

export type PdfFileRejection = "not-pdf" | "too-large";

const PDF_HEADER = "%PDF-";

export async function validatePdfFile(
  file: Pick<Blob, "size" | "slice">,
): Promise<PdfFileRejection | null> {
  // ブラウザーが付ける MIME タイプは拡張子から決まるので、中身の先頭で判定する
  const header = await file.slice(0, PDF_HEADER.length).text();
  if (header !== PDF_HEADER) return "not-pdf";
  if (file.size > PDF_MAX_BYTES) return "too-large";
  return null;
}
