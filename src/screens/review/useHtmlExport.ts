import { useRef, useState } from "react";
import type { HtmlExportSource } from "./export-html";
import type { ExportHtmlStatus } from "./ReviewScreen";

// 早い return より前で呼べるよう、データは run に渡す
export function useHtmlExport() {
  const [status, setStatus] = useState<ExportHtmlStatus>("idle");
  // ボタンを押せなくする描き直しより先に、2回目の押下が届いたときに弾く
  const running = useRef(false);

  function run(source: HtmlExportSource) {
    if (running.current) return;
    running.current = true;
    setStatus("exporting");
    // react-dom/server を含むので、押したときに読み込む（ADR 076）
    void import("./export-html")
      .then(({ exportHtml }) => exportHtml(source))
      .then(
        () => setStatus("idle"),
        (error: unknown) => {
          console.error(error);
          setStatus("failed");
        },
      )
      .finally(() => {
        running.current = false;
      });
  }

  return { status, run };
}
