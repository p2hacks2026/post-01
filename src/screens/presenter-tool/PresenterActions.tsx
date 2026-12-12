import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Menu } from "@base-ui/react/menu";
import {
  IconArrowBackUp,
  IconExternalLink,
  IconLoader2,
  IconMenu2,
  IconPower,
  IconRotateClockwise,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useEffectEvent, useState } from "react";
import { ConfirmDialogPopup } from "../../components/ConfirmDialogPopup";
import { CopyJoinLinkButton } from "../../features/presentation-links/CopyJoinLinkButton";
import { presenterButton } from "./presenter-button";

const menuItemClass =
  "flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-base font-bold whitespace-nowrap text-white outline-none data-highlighted:bg-dark-text/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-secondary";

const triggerIconClass =
  "absolute inset-0 size-5.5 transition-[opacity,rotate,scale] duration-[100ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-data-popup-open:duration-[160ms] motion-reduce:transition-opacity";

function MenuArrowIcon() {
  return (
    <svg width="14" height="8" viewBox="0 0 14 8" fill="none" className="block">
      <path d="M0.5 0H13.5V1L7 7.2L0.5 1V0Z" className="fill-dark-menu-surface" />
      <path d="M0 1H0.5L7 7.2L13.5 1H14" className="stroke-dark-menu-border" strokeWidth="1" />
    </svg>
  );
}

const overlays = ["menu", "end-confirm", "reset-confirm", "prepare-confirm"] as const;
export type PresenterOverlay = (typeof overlays)[number];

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  // メニューの項目から開く確認は、メニューが閉じても残るようにメニューの外に置く
  const [prepareConfirmOpen, setPrepareConfirmOpen] = useState(false);

  const notifyOverlayChange = useEffectEvent(onOverlayChange);
  const changeOverlay = (overlay: PresenterOverlay, setOpen: (open: boolean) => void) => {
    return (open: boolean) => {
      setOpen(open);
      onOverlayChange(overlay, open);
    };
  };
  const changeMenuOpen = changeOverlay("menu", setMenuOpen);
  const changeEndConfirmOpen = changeOverlay("end-confirm", setEndConfirmOpen);
  const changeResetConfirmOpen = changeOverlay("reset-confirm", setResetConfirmOpen);
  const changePrepareConfirmOpen = changeOverlay("prepare-confirm", setPrepareConfirmOpen);
  // 開いたまま外れても、背後のスライドを止めたままにしない
  useEffect(
    () => () => {
      for (const overlay of overlays) notifyOverlayChange(overlay, false);
    },
    [],
  );

  return (
    <div className="flex shrink-0 flex-col gap-2">
      <CopyJoinLinkButton
        joinUrl={joinUrl}
        className={presenterButton()}
        onCopyFailed={onCopyJoinLinkFailed}
      />
      <div className="flex gap-2">
        <AlertDialog.Root open={endConfirmOpen} onOpenChange={changeEndConfirmOpen}>
          <AlertDialog.Trigger
            disabled={ending}
            aria-busy={ending || undefined}
            className={presenterButton({ tone: "danger" })}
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
        <Menu.Root open={menuOpen} onOpenChange={changeMenuOpen}>
          <Menu.Trigger
            aria-label="発表メニュー"
            className={`${presenterButton()} group transition-colors duration-[160ms] data-popup-open:border-dark-menu-border data-popup-open:bg-dark-menu-surface data-popup-open:hover:border-dark-text`}
          >
            <span aria-hidden="true" className="relative size-5.5">
              <IconMenu2
                className={`${triggerIconClass} scale-100 rotate-0 opacity-100 group-data-popup-open:scale-75 group-data-popup-open:rotate-90 group-data-popup-open:opacity-0 motion-reduce:group-data-popup-open:scale-100 motion-reduce:group-data-popup-open:rotate-0`}
              />
              <IconX
                className={`${triggerIconClass} scale-75 -rotate-90 opacity-0 group-data-popup-open:scale-100 group-data-popup-open:rotate-0 group-data-popup-open:opacity-100 motion-reduce:scale-100 motion-reduce:rotate-0`}
              />
            </span>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="top" align="end" sideOffset={12}>
              <Menu.Popup
                aria-label="発表メニュー"
                // 確認モーダルを開くときは、メニューが閉じ終わったあとにフォーカスを戻さない
                finalFocus={!resetConfirmOpen && !prepareConfirmOpen}
                className="relative flex origin-(--transform-origin) flex-col rounded-[11px] border border-dark-menu-border bg-dark-menu-surface p-1.5 antialiased drop-shadow-[0_8px_12px_#000000ab] transition-[opacity,translate,scale] duration-[160ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] outline-none data-ending-style:translate-y-[6px] data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-[100ms] data-starting-style:translate-y-[6px] data-starting-style:scale-[0.97] data-starting-style:opacity-0 motion-reduce:transition-opacity motion-reduce:data-ending-style:translate-y-0 motion-reduce:data-ending-style:scale-100 motion-reduce:data-starting-style:translate-y-0 motion-reduce:data-starting-style:scale-100"
              >
                <Menu.Arrow className="-ml-px data-[side=top]:-bottom-[7.5px]">
                  <MenuArrowIcon />
                </Menu.Arrow>
                <Menu.Item className={menuItemClass} onClick={onOpenDisplay}>
                  <IconExternalLink aria-hidden="true" className="size-5.5 shrink-0" />
                  発表画面を開く
                </Menu.Item>
                <Menu.Item className={menuItemClass} onClick={() => changeResetConfirmOpen(true)}>
                  <IconRotateClockwise aria-hidden="true" className="size-5.5 shrink-0" />
                  経過時間をリセット
                </Menu.Item>
                <Menu.Separator className="mx-1 my-1.5 h-px bg-dark-menu-border" />
                <Menu.Item className={menuItemClass} onClick={() => changePrepareConfirmOpen(true)}>
                  <IconArrowBackUp aria-hidden="true" className="size-5.5 shrink-0" />
                  準備に戻る
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        <AlertDialog.Root open={resetConfirmOpen} onOpenChange={changeResetConfirmOpen}>
          <ConfirmDialogPopup
            title="経過時間をリセットしますか？"
            description={"経過時間が 0:00 に戻ります\nこれまでの「！」の時間は「開始前」になります"}
            confirmLabel="リセットする"
            onConfirm={onResetTimer}
          />
        </AlertDialog.Root>
        <AlertDialog.Root open={prepareConfirmOpen} onOpenChange={changePrepareConfirmOpen}>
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
