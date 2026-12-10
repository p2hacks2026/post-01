import { AlertDialog } from "@base-ui/react/alert-dialog";
import { IconFileUpload, IconLoader2 } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { ConfirmDialogPopup } from "../../components/ConfirmDialogPopup";
import { setupButtonClass } from "./setup-button";

export function PdfReplaceButton({
  replacing,
  disabled,
  onReplace,
}: {
  replacing: boolean;
  disabled: boolean;
  onReplace: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  return (
    <>
      <button
        type="button"
        disabled={disabled || replacing}
        className={`${setupButtonClass} w-full`}
        onClick={() => inputRef.current?.click()}
      >
        {replacing ? (
          <IconLoader2 aria-hidden="true" className="size-5.5 animate-spin text-primary" />
        ) : (
          <IconFileUpload aria-hidden="true" className="size-5.5" />
        )}
        <span className="flex-1 text-center">
          {replacing ? "PDFを差し替えています" : "PDFを差し替える"}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          // 値を空にしないと、キャンセルしたあとに同じファイルを選び直したとき change が起きない
          event.currentTarget.value = "";
          if (file) setSelectedFile(file);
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
