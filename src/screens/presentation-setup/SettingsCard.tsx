import { Dialog } from "@base-ui/react/dialog";
import { IconPencil } from "@tabler/icons-react";
import { useState } from "react";
import { cardClass, cardInputClass } from "../../components/card";
import {
  dialogBackdropClass,
  dialogPopupMotionClass,
  hoverMotionClass,
} from "../../components/motion";
import { setupButtonClass } from "./setup-button";

export type PresentationNames = { presentationName: string; presenterName: string };

// カードの外を押すか Esc で閉じたときは onSave を呼ばない。
// onSave が false を返したときは、カードを開いたままにして保存できなかったことを出す
export function SettingsCard({
  names,
  presentationNameRequired,
  onSave,
}: {
  names: PresentationNames;
  // 発表を作ったあとは、発表名を空にできない
  presentationNameRequired: boolean;
  onSave: (names: PresentationNames) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function save(form: FormData) {
    const presentationName = form.get("presentationName");
    const presenterName = form.get("presenterName");
    const newNames = {
      presentationName: typeof presentationName === "string" ? presentationName.trim() : "",
      presenterName: typeof presenterName === "string" ? presenterName.trim() : "",
    };
    if (presentationNameRequired && newNames.presentationName === "") {
      setError("スライドタイトルを入力してください");
      return;
    }
    setSaving(true);
    setError(undefined);
    try {
      if (await onSave(newNames)) {
        setOpen(false);
      } else {
        setError("保存できませんでした。もう一度お試しください");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        // 保存の途中で閉じると、保存できなかったことを出せなくなる
        if (saving) return;
        setOpen(nextOpen);
        setError(undefined);
      }}
    >
      <Dialog.Trigger aria-label="設定" className={`${setupButtonClass} shrink-0`}>
        <IconPencil aria-hidden="true" className="size-5.5" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className={dialogBackdropClass} />
        <Dialog.Popup
          aria-label="設定"
          className={`${cardClass} ${dialogPopupMotionClass} fixed top-1/2 left-1/2 max-w-[calc(100%-2rem)] -translate-1/2`}
        >
          <form
            className="flex flex-col items-center gap-12 leading-[normal]"
            onSubmit={(event) => {
              event.preventDefault();
              void save(new FormData(event.currentTarget));
            }}
          >
            <label className="flex w-full flex-col gap-2">
              スライドタイトル
              <input
                name="presentationName"
                defaultValue={names.presentationName}
                autoComplete="off"
                className={cardInputClass}
              />
            </label>
            <label className="flex w-full flex-col gap-2">
              ユーザーネーム
              <input
                name="presenterName"
                defaultValue={names.presenterName}
                autoComplete="off"
                className={cardInputClass}
              />
            </label>
            <div className="flex flex-col items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className={`h-12 w-40 cursor-pointer rounded-lg bg-primary text-xl font-bold text-dark-text hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:cursor-default disabled:opacity-50 ${hoverMotionClass}`}
              >
                設定
              </button>
              {error && (
                <p role="alert" className="text-sm font-bold text-primary">
                  {error}
                </p>
              )}
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
