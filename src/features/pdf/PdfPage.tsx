import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useEffect, useRef } from "react";

export function PdfPage({
  pdf,
  pageNumber,
  width,
}: {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  width: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ignore = false;
    let renderTask: RenderTask | undefined;

    pdf
      .getPage(pageNumber)
      .then((page) => {
        if (ignore) return;
        const scale = (width / page.getViewport({ scale: 1 }).width) * window.devicePixelRatio;
        const viewport = page.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        renderTask = page.render({ canvas, viewport });
        return renderTask.promise;
      })
      .catch((error: unknown) => {
        // 後始末のあとに届く失敗は、描画の中止か、呼び出し側が pdf を閉じたことによる
        if (!ignore) throw error;
      });

    // pdf.js は、描画の途中の canvas に次の描画を始めると例外を投げる
    return () => {
      ignore = true;
      renderTask?.cancel();
    };
  }, [pdf, pageNumber, width]);

  return <canvas ref={canvasRef} style={{ width }} />;
}
