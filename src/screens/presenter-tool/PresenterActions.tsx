import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Menu } from "@base-ui/react/menu";
import {
  IconCheck,
  IconCopy,
  IconMenu2,
  IconPower,
  IconPresentation,
  IconRotateClockwise,
} from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

const buttonClass =
  "flex h-10 cursor-pointer items-center justify-center gap-2.5 rounded-[7px] border border-dark-border bg-dark-surface p-2 font-bold text-white hover:border-dark-text focus-visible:outline-2 focus-visible:outline-secondary";
const menuItemClass = buttonClass + " data-highlighted:outline data-highlighted:outline-dark-text";

type PresenterActionsProps = {
  joinUrl: string;
  displayUrl: string;
  onResetTimer: () => void;
  onEnd: () => void;
  onOverlayChange: (open: boolean) => void;
};

function CopyJoinLink({ joinUrl }: { joinUrl: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timeout.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    // TODO: コピーのフィードバックが決まったら、アイコンと表示時間を合わせる。
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setStatus("idle"), 2000);
  }

  return (
    <div className="relative">
      <button type="button" aria-label="参加リンクをコピー" className={buttonClass} onClick={copy}>
        {status === "copied" ? (
          <IconCheck aria-hidden="true" className="size-5.5" />
        ) : (
          <IconCopy aria-hidden="true" className="size-5.5" />
        )}
        参加リンク
      </button>
      <output
        className={
          status === "failed"
            ? "absolute right-0 bottom-full mb-1 w-max rounded bg-dark-surface px-2 text-sm text-dark-text"
            : "sr-only"
        }
      >
        {status === "copied" && "参加リンクをコピーしました"}
        {status === "failed" && "参加リンクをコピーできませんでした"}
      </output>
    </div>
  );
}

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
      <CopyJoinLink joinUrl={joinUrl} />
      <div className="flex gap-2">
        {/* TODO: 終了確認のデザインが決まったら、文言と見た目を合わせる。 */}
        <AlertDialog.Root onOpenChange={onOverlayChange}>
          <AlertDialog.Trigger className={buttonClass}>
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
                <AlertDialog.Close className={buttonClass}>キャンセル</AlertDialog.Close>
                <AlertDialog.Close className={buttonClass} onClick={onEnd}>
                  発表を終了
                </AlertDialog.Close>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        </AlertDialog.Root>
        <Menu.Root onOpenChange={onOverlayChange}>
          <Menu.Trigger aria-label="発表メニュー" className={buttonClass}>
            <IconMenu2 aria-hidden="true" className="size-5.5" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="top" align="end" sideOffset={8}>
              {/* TODO: メニューのアニメーションと、発表画面を開く項目に添えるキー操作の説明はデザイン確定後に加える。 */}
              <Menu.Popup
                aria-label="発表メニュー"
                className="flex flex-col gap-2 rounded-[11px] border border-dark-border bg-dark-surface p-1.5 antialiased outline-none"
              >
                <Menu.Item
                  className={menuItemClass}
                  onClick={() => window.open(displayUrl, "_blank", "popup,noopener,noreferrer")}
                >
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
