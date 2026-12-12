import { PDF_MAX_BYTES } from "@shared/limits";
import { IconFileUpload } from "@tabler/icons-react";
import { useRef } from "react";
import type { ImportProgress } from "./import-progress";
import { PdfProgress } from "./PdfProgress";

export type ImportError =
  | "not-pdf"
  | "too-large"
  | "unsupported-browser"
  | "failed"
  | "upload-failed"
  | "names-save-failed"
  | "open-failed";

const PDF_MAX_MEGABYTES = PDF_MAX_BYTES / 1024 / 1024;

export const IMPORT_ERROR_MESSAGES: Record<ImportError, string> = {
  "not-pdf": "PDF ファイルを選んでください",
  "too-large": `${PDF_MAX_MEGABYTES}MB 以下の PDF を選んでください`,
  "unsupported-browser": "このブラウザでは PDF を取り込めません",
  failed: "PDF を取り込めませんでした。もう一度お試しください",
  "upload-failed": "スライドの画像を送信できませんでした",
  "open-failed": "スライドを読み込めませんでした",
  "names-save-failed": "スライドタイトルとユーザーネームを保存できませんでした",
};

export const RETRY_LABELS: Partial<Record<ImportError, string>> = {
  "upload-failed": "画像の送信を再試行",
  "names-save-failed": "保存を再試行",
  "open-failed": "読み込みを再試行",
};

export function PdfDropZone({
  importing,
  importProgress,
  importError,
  onFileSelect,
  onRetryUpload,
  variant = "drop-area",
}: {
  variant?: "drop-area" | "below-slide";
  importing: boolean;
  importProgress?: ImportProgress;
  importError?: ImportError;
  onFileSelect: (file: File) => void;
  onRetryUpload?: () => void;
}) {
  const belowSlide = variant === "below-slide";
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      aria-busy={importing}
      className={
        belowSlide
          ? "flex min-h-34 flex-col items-center justify-center gap-2 rounded-xl border border-dark-border bg-dark-surface p-4"
          : "flex size-full flex-col items-center justify-center gap-6 rounded-xl border-4 border-dashed border-dark-border bg-dark-surface"
      }
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        // 既定の動きのままだと、ブラウザが置かれたファイルを開いて画面から離れる
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (!importing && file) onFileSelect(file);
      }}
    >
      {importing ? (
        <PdfProgress variant={variant} label="PDF を取り込んでいます" progress={importProgress} />
      ) : (
        <>
          {!belowSlide && (
            <>
              <IconFileUpload className="size-20 text-primary" stroke={1.5} />
              <p className="text-xl font-bold">ここにファイルをドラッグして置くか</p>
            </>
          )}
          <div
            className={
              belowSlide
                ? "flex flex-wrap items-center justify-center gap-4"
                : "flex flex-col items-center gap-2"
            }
          >
            <button
              type="button"
              className="h-16 cursor-pointer rounded-[7px] border border-dark-border bg-dark-bg px-9 text-xl font-bold text-primary hover:border-dark-text focus-visible:outline-2 focus-visible:outline-secondary"
              onClick={() => inputRef.current?.click()}
            >
              ファイルを選ぶ
            </button>
            {!belowSlide && (
              <p className="flex gap-2.5 text-xs tracking-[-0.08em] text-dark-text-muted">
                <span>PDF</span>
                <span>1ファイル {PDF_MAX_MEGABYTES}MBまで</span>
              </p>
            )}
            {importError && (
              <p role="alert" className="text-sm font-bold text-primary">
                {IMPORT_ERROR_MESSAGES[importError]}
              </p>
            )}
            {onRetryUpload && (
              <button
                type="button"
                className="font-bold text-primary underline"
                onClick={onRetryUpload}
              >
                {importError && RETRY_LABELS[importError]}
              </button>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            hidden
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              // 値を空にしないと、取り込めなかったあとに同じファイルを選び直したとき change が起きない
              event.currentTarget.value = "";
              if (file) onFileSelect(file);
            }}
          />
        </>
      )}
    </div>
  );
}
