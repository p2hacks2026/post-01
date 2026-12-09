import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Menu } from "@base-ui/react/menu";
import { IconMenu2, IconPower, IconPresentation, IconRotateClockwise } from "@tabler/icons-react";
import { CopyJoinLinkButton } from "../../features/presentation-links/CopyJoinLinkButton";
import { openDisplayWindow } from "../../features/presentation-links/open-display-window";
import { presenterButtonClass } from "./presenter-button";

const menuItemClass =
  presenterButtonClass + " data-highlighted:outline data-highlighted:outline-dark-text";

type PresenterActionsProps = {
  joinUrl: string;
  displayUrl: string;
  onResetTimer: () => void;
  onEnd: () => void;
  onOverlayChange: (open: boolean) => void;
};

export function PresenterActions({
  joinUrl,
  displayUrl,
  onResetTimer,
  onEnd,
  onOverlayChange,
}: PresenterActionsProps) {
  return (
    // TODO: 開始前のデザインが決まったら、参加リンク・終了・メニューの表示を合わせる。
    <div className="flex shrink-0 flex-col gap-2">
      <CopyJoinLinkButton joinUrl={joinUrl} className={presenterButtonClass} />
      <div className="flex gap-2">
        {/* TODO: 終了確認のデザインが決まったら、文言と見た目を合わせる。 */}
        <AlertDialog.Root onOpenChange={onOverlayChange}>
          <AlertDialog.Trigger className={presenterButtonClass}>
            <IconPower aria-hidden="true" className="size-5.5" />
            終了
          </AlertDialog.Trigger>
          <AlertDialog.Portal>
            <AlertDialog.Backdrop className="fixed inset-0 bg-black/50" />
            <AlertDialog.Popup className="fixed top-1/2 left-1/2 flex w-96 max-w-[calc(100%-2rem)] -translate-1/2 flex-col gap-6 rounded-xl border border-dark-border bg-dark-surface p-6 text-dark-text antialiased shadow-lg">
              <AlertDialog.Title className="text-xl font-bold">
                発表を終了しますか？
              </AlertDialog.Title>
              <div className="flex justify-end gap-3">
                <AlertDialog.Close className={presenterButtonClass}>キャンセル</AlertDialog.Close>
                <AlertDialog.Close className={presenterButtonClass} onClick={onEnd}>
                  発表を終了
                </AlertDialog.Close>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        </AlertDialog.Root>
        <Menu.Root onOpenChange={onOverlayChange}>
          <Menu.Trigger aria-label="発表メニュー" className={presenterButtonClass}>
            <IconMenu2 aria-hidden="true" className="size-5.5" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="top" align="end" sideOffset={8}>
              {/* TODO: メニューのアニメーションと、発表画面を開く項目に添えるキー操作の説明はデザイン確定後に加える。 */}
              <Menu.Popup
                aria-label="発表メニュー"
                className="flex flex-col gap-2 rounded-[11px] border border-dark-border bg-dark-surface p-1.5 antialiased outline-none"
              >
                <Menu.Item className={menuItemClass} onClick={() => openDisplayWindow(displayUrl)}>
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
