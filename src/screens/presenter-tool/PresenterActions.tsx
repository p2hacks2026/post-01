import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Menu } from "@base-ui/react/menu";
import {
  IconLoader2,
  IconMenu2,
  IconPower,
  IconPresentation,
  IconRotateClockwise,
} from "@tabler/icons-react";
import { ConfirmDialogPopup } from "../../components/ConfirmDialogPopup";
import { CopyJoinLinkButton } from "../../features/presentation-links/CopyJoinLinkButton";
import { presenterButtonClass } from "./presenter-button";

const menuItemClass =
  presenterButtonClass + " data-highlighted:outline data-highlighted:outline-dark-text";

type PresenterActionsProps = {
  joinUrl: string;
  ending: boolean;
  onOpenDisplay: () => void;
  onCopyJoinLinkFailed: () => void;
  onResetTimer: () => void;
  onEnd: () => void;
  onOverlayChange: (open: boolean) => void;
};

export function PresenterActions({
  joinUrl,
  ending,
  onOpenDisplay,
  onCopyJoinLinkFailed,
  onResetTimer,
  onEnd,
  onOverlayChange,
}: PresenterActionsProps) {
  return (
    <div className="flex shrink-0 flex-col gap-2">
      <CopyJoinLinkButton
        joinUrl={joinUrl}
        className={presenterButtonClass}
        onCopyFailed={onCopyJoinLinkFailed}
      />
      <div className="flex gap-2">
        <AlertDialog.Root onOpenChange={onOverlayChange}>
          <AlertDialog.Trigger
            disabled={ending}
            aria-busy={ending || undefined}
            className={presenterButtonClass}
          >
            {ending ? (
              <IconLoader2 aria-hidden="true" className="size-5.5 shrink-0 animate-spin" />
            ) : (
              <IconPower aria-hidden="true" className="size-5.5 shrink-0" />
            )}
            <span className="whitespace-nowrap">{ending ? "終了中" : "終了"}</span>
          </AlertDialog.Trigger>
          <ConfirmDialogPopup
            title="発表を終了しますか？"
            description="終了すると、発表を再開できません"
            confirmLabel="発表を終了"
            onConfirm={onEnd}
          />
        </AlertDialog.Root>
        <Menu.Root onOpenChange={onOverlayChange}>
          <Menu.Trigger aria-label="発表メニュー" className={presenterButtonClass}>
            <IconMenu2 aria-hidden="true" className="size-5.5" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="top" align="end" sideOffset={8}>
              <Menu.Popup
                aria-label="発表メニュー"
                className="flex flex-col gap-2 rounded-[11px] border border-dark-border bg-dark-surface p-1.5 antialiased outline-none"
              >
                <Menu.Item className={menuItemClass} onClick={onOpenDisplay}>
                  <IconPresentation aria-hidden="true" className="size-5.5" />
                  発表画面を開く
                </Menu.Item>
                <Menu.Item className={menuItemClass} onClick={onResetTimer}>
                  <IconRotateClockwise aria-hidden="true" className="size-5.5" />
                  発表をやり直す
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </div>
    </div>
  );
}
