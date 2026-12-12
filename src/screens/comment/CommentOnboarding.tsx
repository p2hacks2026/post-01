import { Dialog } from "@base-ui/react/dialog";
import { IconKeyboard, IconMessage, IconMoodPlus, IconPointer } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { cardClass } from "../../components/card";

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-[4px] bg-dark-bg px-1 font-sans text-xs leading-none font-bold text-dark-text">
      {children}
    </kbd>
  );
}

const STEPS = [
  {
    Icon: IconPointer,
    title: "リアクションを置く",
    description: "スライドをクリックした場所に置けます",
  },
  {
    Icon: IconKeyboard,
    title: "種類を選ぶ",
    description: (
      <>
        スライドの下のバーをクリックするか、
        <br />
        <Key>1</Key>〜<Key>6</Key> と <Key>←</Key>
        <Key>→</Key> のキーで切り替えられます
      </>
    ),
  },
  {
    Icon: IconMessage,
    title: "コメントを送る",
    description: (
      <>
        文字を入力して <Key>Enter</Key> で送信できます
        <br />
        入力後にスライドをクリックした場所にも置けます
      </>
    ),
  },
  {
    Icon: IconMoodPlus,
    title: "コメントにリアクションを付ける",
    description: "コメント欄の「！」から種類を選べます",
  },
];

export function CommentOnboarding({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Popup
          className={`${cardClass} fixed top-1/2 left-1/2 z-40 flex max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)] -translate-1/2 flex-col items-center gap-10 overflow-y-auto`}
        >
          <Dialog.Title className="text-[28px] font-bold">コメント画面の使い方</Dialog.Title>
          <ul className="flex w-full flex-col gap-6">
            {STEPS.map(({ Icon, title, description }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-base-bg">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <div className="flex flex-col gap-1">
                  <p className="font-bold">{title}</p>
                  <p className="text-sm/relaxed text-light-border">{description}</p>
                </div>
              </li>
            ))}
          </ul>
          <Dialog.Close className="flex h-12 w-40 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary text-xl font-bold text-dark-text hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary">
            はじめる
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
