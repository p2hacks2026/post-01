import { useRef, useState } from "react";
import { useNotice } from "../../components/Notice";
import type { HtmlExportSource } from "./export-html";
import type { ExportHtmlStatus } from "./ReviewScreen";

// 早い return より前で呼べるよう、データは run に渡す
export function useHtmlExport() {
  const [status, setStatus] = useState<ExportHtmlStatus>({ kind: "idle" });
  const notice = useNotice();
  // ボタンを押せなくする描き直しより先に、2回目の押下が届いたときに弾く
  const running = useRef(false);

  function run(source: HtmlExportSource) {
    if (running.current) return;
    running.current = true;
    const total = source.slides.length;
    setStatus({ kind: "exporting", done: 0, total });
    // react-dom/server を含むので、押したときに読み込む（ADR 076）
    void import("./export-html")
      .then(({ exportHtml }) =>
        exportHtml(source, (done) => setStatus({ kind: "exporting", done, total })),
      )
      .catch((error: unknown) => {
        console.error(error);
        // TODO: 作れなかったときの知らせは md に書かれていないので、決まるまでの仮の実装
        notice.show("HTMLファイルを作れませんでした");
      })
      .finally(() => {
        running.current = false;
        setStatus({ kind: "idle" });
      });
  }

  return { status, run };
}
