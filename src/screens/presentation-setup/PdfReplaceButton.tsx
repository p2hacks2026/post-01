import { AlertDialog } from "@base-ui/react/alert-dialog";
import { IconFileUpload, IconLoader2 } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { ConfirmDialogPopup } from "../../components/ConfirmDialogPopup";
import { type PdfFileRejection, validatePdfFile } from "../../features/pdf/validatePdfFile";
import { type ImportProgress, importProgressPercent } from "./import-progress";
import { setupButtonClass } from "./setup-button";

export function PdfReplaceButton({
  replacing,
  progress,
  disabled,
  locked,
  onReplace,
  onReject,
}: {
  replacing: boolean;
  progress?: ImportProgress;
  disabled: boolean;
  // 「！」が届いた発表では差し替えられないので、押せなくして理由を出す
  locked: boolean;
  onReplace: (file: File) => void;
  // 選んだファイルを差し替えに使えないときは、確認を出さずにこれを呼ぶ
  onReject: (reason: PdfFileRejection) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const replacingLabel = progress
    ? `差し替え中 ${importProgressPercent(progress)}%`
    : "PDFを差し替えています";

  return (
    <>
      <button
        type="button"
        disabled={disabled || locked || replacing}
        className={`${setupButtonClass} w-full`}
        onClick={() => inputRef.current?.click()}
      >
        {replacing ? (
          <IconLoader2 aria-hidden="true" className="size-5.5 animate-spin text-primary" />
        ) : (
          <IconFileUpload aria-hidden="true" className="size-5.5" />
        )}
        <span className="flex-1 text-center tabular-nums">
          {replacing ? replacingLabel : "PDFを差し替える"}
        </span>
      </button>
      {locked && (
        <p className="mt-2 text-[13px] leading-[normal] font-bold whitespace-pre-line text-dark-text-muted">
          {"「！」が届いた発表では、\nPDFを差し替えられません"}
        </p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          // 値を空にしないと、キャンセルしたあとに同じファイルを選び直したとき change が起きない
          event.currentTarget.value = "";
          if (!file) return;
          // 読めないファイルはここでは弾かず、差し替えの中で読めなかったことを出す
          void validatePdfFile(file)
            .catch(() => null)
            .then((rejection) => {
              if (rejection) onReject(rejection);
              else setSelectedFile(file);
            });
        }}
      />
      <AlertDialog.Root
        open={selectedFile !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedFile(null);
        }}
      >
        <ConfirmDialogPopup
          title="PDFを差し替えますか？"
          description={
            "スライドを新しいPDFに差し替えます\n\nページ数が減っている場合、\n減ったページの台本は削除されます"
          }
          confirmLabel="差し替える"
          onConfirm={() => {
            if (selectedFile) onReplace(selectedFile);
          }}
        />
      </AlertDialog.Root>
    </>
  );
}
