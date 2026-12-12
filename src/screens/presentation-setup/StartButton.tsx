import { AlertDialog } from "@base-ui/react/alert-dialog";
import { IconLoader2, IconPlayerPlay } from "@tabler/icons-react";
import { ConfirmDialogPopup } from "../../components/ConfirmDialogPopup";
import { setupButtonClass } from "./setup-button";

export function StartButton({
  disabled,
  starting,
  onStart,
}: {
  disabled: boolean;
  starting: boolean;
  onStart: () => void;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger
        disabled={disabled || starting}
        aria-busy={starting || undefined}
        className={`${setupButtonClass} w-full`}
      >
        {starting ? (
          <IconLoader2 aria-hidden="true" className="size-5.5 shrink-0 animate-spin" />
        ) : (
          <IconPlayerPlay aria-hidden="true" className="size-5.5 shrink-0" />
        )}
        {starting ? "開始中" : "発表を開始"}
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
