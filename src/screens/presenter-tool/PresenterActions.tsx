import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Menu } from "@base-ui/react/menu";
import {
  IconArrowBackUp,
  IconLoader2,
  IconMenu2,
  IconPower,
  IconPresentation,
  IconRotateClockwise,
} from "@tabler/icons-react";
import { useState } from "react";
import { ConfirmDialogPopup } from "../../components/ConfirmDialogPopup";
import { CopyJoinLinkButton } from "../../features/presentation-links/CopyJoinLinkButton";
import { presenterButtonClass } from "./presenter-button";

const menuItemClass =
  presenterButtonClass + " data-highlighted:outline data-highlighted:outline-dark-text";

export type PresenterOverlay = "menu" | "end-confirm" | "prepare-confirm";

type PresenterActionsProps = {
  joinUrl: string;
  ending: boolean;
  onOpenDisplay: () => void;
  onCopyJoinLinkFailed: () => void;
  onResetTimer: () => void;
  onPrepare: () => void;
  onEnd: () => void;
  onOverlayChange: (overlay: PresenterOverlay, open: boolean) => void;
};

export function PresenterActions({
  joinUrl,
  ending,
  onOpenDisplay,
  onCopyJoinLinkFailed,
  onResetTimer,
  onPrepare,
  onEnd,
  onOverlayChange,
}: PresenterActionsProps) {
  // メニューの項目から開く確認は、メニューが閉じても残るようにメニューの外に置く
  const [prepareOpen, setPrepareOpen] = useState(false);
  const changePrepareOpen = (open: boolean) => {
    setPrepareOpen(open);
    onOverlayChange("prepare-confirm", open);
  };

  return (
    <div className="flex shrink-0 flex-col gap-2">
      <CopyJoinLinkButton
        joinUrl={joinUrl}
        className={presenterButtonClass}
        onCopyFailed={onCopyJoinLinkFailed}
      />
      <div className="flex gap-2">
        <AlertDialog.Root onOpenChange={(open) => onOverlayChange("end-confirm", open)}>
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
            confirmLabel="発表を終了"
            onConfirm={onEnd}
          />
        </AlertDialog.Root>
        <Menu.Root onOpenChange={(open) => onOverlayChange("menu", open)}>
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
                <Menu.Separator className="mx-1 h-px bg-dark-border" />
                <Menu.Item className={menuItemClass} onClick={() => changePrepareOpen(true)}>
                  <IconArrowBackUp aria-hidden="true" className="size-5.5" />
                  準備に戻る
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        <AlertDialog.Root open={prepareOpen} onOpenChange={changePrepareOpen}>
          <ConfirmDialogPopup
            title="準備に戻りますか？"
            confirmLabel="準備に戻る"
            onConfirm={onPrepare}
          />
        </AlertDialog.Root>
      </div>
    </div>
  );
}
