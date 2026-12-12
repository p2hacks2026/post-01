import type { ExclamationWords } from "@shared/exclamation";
import { formatExclamationTime } from "../../features/exclamation/exclamation-time";
import { EXCLAMATION_KIND_ICON_DATA_URLS } from "../../features/exclamation/kind-icon-data-urls";
import { loadCloudFont, placeWords } from "../../features/exclamation/cloud-layout";
import { orderedReactionCounts } from "../../features/exclamation/reaction-counts";
import { countWords } from "../../features/exclamation/word-cloud";
import { VARIANT_STYLES } from "../../features/exclamation/WordCloud";
import {
  buildHtmlExport,
  type HtmlExportInput,
  type HtmlExportSlide,
  WORD_CLOUD_HEADING,
} from "../../features/html-export/buildHtmlExport";
import { CLOUD_AREA } from "../../features/html-export/cloud-area";
import { downloadHtml } from "../../features/html-export/download";
import { embedFonts } from "../../features/html-export/embed-fonts";
import { htmlFileName } from "../../features/html-export/file-name";
import { slideImageToDataUrl } from "../../features/html-export/slide-image";
import { formatPresentationTime } from "./presentation-time";
import type { ReviewContent } from "./ReviewScreen";
import { textlessCountsByKind } from "./review-exclamations";

export type HtmlExportSource = Pick<
  ReviewContent,
  "presentationName" | "presenterName" | "startedAt" | "endedAt" | "slides" | "timeOrigin"
> & {
  exclamationWords: readonly ExclamationWords[];
};

// 振り返り画面が取ってある発表と「！」から HTML ファイルを作り、ダウンロードさせる
// onProgress には、スライドの画像を1枚入れ終えるたびに入れ終えた枚数を渡す
export async function exportHtml(
  source: HtmlExportSource,
  onProgress: (done: number) => void,
): Promise<void> {
  // TODO: 画像を1枚でも取れなければ全体を失敗にする。md に書かれていないので決まるまでの実装
  const slides: HtmlExportSlide[] = [];
  // 縮める途中の画像を同時に何枚もメモリに持たないよう、1枚ずつ処理する
  for (const slide of source.slides) {
    slides.push({
      imageDataUrl: await slideImageToDataUrl(slide.imageUrl),
      exclamations: slide.exclamations.map((exclamation) => ({
        ...exclamation,
        time: formatExclamationTime(exclamation.sentAt, source.timeOrigin),
        reactionCounts: orderedReactionCounts(exclamation.reactionCounts).map(
          ({ kind, count }) => ({ kindId: kind.id, count }),
        ),
      })),
      textlessCounts: textlessCountsByKind(slide.exclamations).map(({ kind, count }) => ({
        kindId: kind.id,
        count,
      })),
    });
    onProgress(slides.length);
  }
  const words = countWords(
    source.slides.flatMap((slide) => slide.exclamations),
    source.exclamationWords,
  );
  // 振り返り画面と同じ決まりで、ファイルを作るときに1回だけ置く。読み込めなくても代わりの書体で並べる
  await loadCloudFont(words).catch(() => []);
  const placed = placeWords(words, CLOUD_AREA, VARIANT_STYLES.review, new Map());
  const input: Omit<HtmlExportInput, "fontFaceCss"> = {
    title: source.presentationName,
    presentationName: source.presentationName,
    presenterName: source.presenterName,
    presentationTime: formatPresentationTime(source.startedAt, source.timeOrigin, source.endedAt),
    slides,
    words: placed.map(({ word, label, x, y, fontSize }) => ({
      label,
      x,
      y,
      fontSize,
      color: word.color,
    })),
    kindIconDataUrls: EXCLAMATION_KIND_ICON_DATA_URLS,
  };
  // 入れる書体を選ぶために、書体なしで一度作ったファイルの文字を使う
  const fontFaceCss = await embedFonts({
    sans: buildHtmlExport({ ...input, fontFaceCss: "" }),
    cloud: WORD_CLOUD_HEADING + input.words.map((word) => word.label).join(""),
  });
  const html = buildHtmlExport({ ...input, fontFaceCss });
  downloadHtml(html, htmlFileName(source.presentationName, source.startedAt));
}
