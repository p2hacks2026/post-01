import { AlertDialog } from "@base-ui/react/alert-dialog";
import { IconPlayerPlay } from "@tabler/icons-react";
import { ConfirmDialogPopup } from "../../components/ConfirmDialogPopup";
import { setupButtonClass } from "./setup-button";

export function StartButton({ disabled, onStart }: { disabled: boolean; onStart: () => void }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger disabled={disabled} className={`${setupButtonClass} w-full`}>
        <IconPlayerPlay aria-hidden="true" className="size-5.5" />
        発表を開始
      </AlertDialog.Trigger>
      <ConfirmDialogPopup
        title="発表を開始しますか？"
        description="開始すると、準備中には戻せません"
        confirmLabel="発表を開始"
        onConfirm={onStart}
      />
    </AlertDialog.Root>
  );
}
