import { AlertDialog } from "@base-ui/react/alert-dialog";
import { IconLoader2, IconPlayerPlay } from "@tabler/icons-react";
import { ConfirmDialogPopup } from "../../components/ConfirmDialogPopup";
import { setupButtonClass } from "./setup-button";

const START = {
  label: "発表を開始",
  title: "発表を開始しますか？",
  description: "発表画面を別のウィンドウで開きます",
};
const RESUME = {
  label: "発表に戻る",
  title: "発表に戻りますか？",
  description: "最後に出していたスライドから続けます",
};

// 一度開始した発表では、開始ボタンの代わりに「発表に戻る」を出す
export function StartButton({
  started,
  disabled,
  starting,
  onStart,
}: {
  started: boolean;
  disabled: boolean;
  starting: boolean;
  onStart: () => void;
}) {
  const { label, title, description } = started ? RESUME : START;
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger
        disabled={disabled || starting}
        aria-busy={starting || undefined}
        className={`${setupButtonClass} w-full disabled:aria-busy:opacity-70`}
      >
        {starting ? (
          <IconLoader2 aria-hidden="true" className="size-5.5 shrink-0 animate-spin" />
        ) : (
          <IconPlayerPlay aria-hidden="true" className="size-5.5 shrink-0" />
        )}
        {starting ? "開始中" : label}
      </AlertDialog.Trigger>
      <ConfirmDialogPopup
        title={title}
        description={description}
        confirmLabel={label}
        onConfirm={onStart}
      />
    </AlertDialog.Root>
  );
}
