import { AlertDialog } from "@base-ui/react/alert-dialog";

type ConfirmDialogPopupProps = {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
};

// Figma の「共通モーダル」。AlertDialog.Root と Trigger は使う側で書き、その中に置く
export function ConfirmDialogPopup({
  title,
  description,
  confirmLabel,
  onConfirm,
}: ConfirmDialogPopupProps) {
  const buttonClass =
    "flex h-12 w-40 cursor-pointer items-center justify-center rounded-lg text-xl text-dark-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary";
  return (
    <AlertDialog.Portal>
      <AlertDialog.Backdrop className="fixed inset-0 bg-black/50" />
      <AlertDialog.Popup className="fixed top-1/2 left-1/2 flex w-130 max-w-[calc(100%-2rem)] -translate-1/2 flex-col items-center gap-12 rounded-xl border border-dark-border bg-dark-surface p-12 text-center font-bold text-dark-text antialiased">
        <div className="flex w-full flex-col gap-4">
          <AlertDialog.Title className="text-[28px]">{title}</AlertDialog.Title>
          {/* Figma では色の名前が「line」で、明るい画面の枠線と同じ色 */}
          <AlertDialog.Description className="whitespace-pre-wrap text-light-border">
            {description}
          </AlertDialog.Description>
        </div>
        <div className="flex gap-4">
          <AlertDialog.Close
            className={`${buttonClass} border-2 border-light-border bg-dark-surface hover:border-dark-text`}
          >
            キャンセル
          </AlertDialog.Close>
          <AlertDialog.Close
            className={`${buttonClass} bg-primary hover:brightness-110`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialog.Close>
        </div>
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  );
}
