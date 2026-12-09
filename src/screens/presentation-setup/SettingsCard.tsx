import { Dialog } from "@base-ui/react/dialog";
import { IconSettings } from "@tabler/icons-react";
import { useState } from "react";

// カードの外を押すか Esc で閉じたときは onSave を呼ばない
export function SettingsCard({
  title,
  presenterName,
  onSave,
}: {
  title: string;
  presenterName: string;
  onSave: (title: string, presenterName: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger aria-label="設定" className="shrink-0">
        <IconSettings className="size-6" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/50" />
        <Dialog.Popup
          aria-label="設定"
          className="fixed top-1/2 left-1/2 w-[520px] -translate-1/2 rounded-[20px] bg-light-bg p-12 text-light-text"
        >
          <form
            className="flex flex-col items-center gap-12"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const title = form.get("title");
              const presenterName = form.get("presenterName");
              onSave(
                typeof title === "string" ? title.trim() : "",
                typeof presenterName === "string" ? presenterName.trim() : "",
              );
              setOpen(false);
            }}
          >
            <label className="flex w-full flex-col gap-2">
              スライドタイトル
              <input
                name="title"
                defaultValue={title}
                autoComplete="off"
                className="rounded-lg border-2 border-light-border p-4 text-xl/[normal]"
              />
            </label>
            <label className="flex w-full flex-col gap-2">
              ユーザーネーム
              <input
                name="presenterName"
                defaultValue={presenterName}
                autoComplete="off"
                className="rounded-lg border-2 border-light-border p-4 text-xl/[normal]"
              />
            </label>
            <button
              type="submit"
              className="h-12 w-40 rounded-lg bg-primary text-xl font-bold text-white"
            >
              設定
            </button>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
