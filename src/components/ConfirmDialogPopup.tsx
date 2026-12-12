import { AlertDialog } from "@base-ui/react/alert-dialog";
import { cardClass } from "./card";
import { dialogBackdropClass, dialogPopupMotionClass, hoverMotionClass } from "./motion";

type ConfirmDialogPopupProps = {
  title: string;
  // 渡さないと説明の行を出さない
  description?: string;
  confirmLabel: string;
  onConfirm: () => void;
};

// AlertDialog.Root と Trigger は使う側で書き、その中に置く
export function ConfirmDialogPopup({
  title,
  description,
  confirmLabel,
  onConfirm,
}: ConfirmDialogPopupProps) {
  const buttonClass = `flex h-12 w-40 cursor-pointer items-center justify-center rounded-lg text-xl text-dark-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary ${hoverMotionClass}`;
  return (
    <AlertDialog.Portal>
      <AlertDialog.Backdrop className={dialogBackdropClass} />
      <AlertDialog.Popup
        className={`${cardClass} ${dialogPopupMotionClass} fixed top-1/2 left-1/2 flex max-w-[calc(100%-2rem)] -translate-1/2 flex-col items-center gap-12 text-center font-bold`}
      >
        <div className="flex w-full flex-col gap-4">
          <AlertDialog.Title className="text-[28px]">{title}</AlertDialog.Title>
          {/* Figma では色の名前が「line」で、明るい画面の枠線と同じ色 */}
          {description && (
            <AlertDialog.Description className="whitespace-pre-wrap text-light-border">
              {description}
            </AlertDialog.Description>
          )}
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
