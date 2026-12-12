import { AlertDialog } from "@base-ui/react/alert-dialog";
import { IconPlayerPlay } from "@tabler/icons-react";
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
  onStart,
}: {
  started: boolean;
  disabled: boolean;
  onStart: () => void;
}) {
  const { label, title, description } = started ? RESUME : START;
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger disabled={disabled} className={`${setupButtonClass} w-full`}>
        <IconPlayerPlay aria-hidden="true" className="size-5.5" />
        {label}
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
