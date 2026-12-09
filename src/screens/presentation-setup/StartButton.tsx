import { AlertDialog } from "@base-ui/react/alert-dialog";
import { IconPlayerPlayFilled } from "@tabler/icons-react";

// onStart がないときは押せないボタンとして描く
export function StartButton({ onStart }: { onStart?: () => void }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger
        aria-label="発表を開始"
        disabled={!onStart}
        className="flex size-40 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-md disabled:bg-neutral-200 disabled:shadow-none"
      >
        <IconPlayerPlayFilled className="size-20" />
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 bg-black/40" />
        <AlertDialog.Popup className="fixed top-1/2 left-1/2 flex w-96 -translate-1/2 flex-col gap-6 rounded-lg bg-light-bg p-6 text-light-text shadow-lg">
          <AlertDialog.Title className="text-xl font-bold">発表を開始しますか？</AlertDialog.Title>
          <div className="flex justify-end gap-3">
            <AlertDialog.Close className="h-10 rounded-[5px] border border-light-border px-4 font-bold">
              キャンセル
            </AlertDialog.Close>
            <AlertDialog.Close
              className="h-10 rounded-[5px] bg-primary px-4 font-bold text-white"
              onClick={onStart}
            >
              発表を開始
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
