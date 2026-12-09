import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import { IconArrowUp } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import type { DraftStatus } from "./comment-state";

type Props = {
  status: DraftStatus;
  onSubmit: (text: string) => void;
};

// 入力の枠を閉じると外され、書いた文章も消える
export function CommentInput({ status, onSubmit }: Props) {
  const sending = status === "sending";
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <form
      className="relative flex h-15 w-72 items-center gap-2 rounded-[5px] bg-neutral-800 pr-4 pl-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(text);
      }}
    >
      {/*
        input は改行を入力できず、貼り付けた文章の改行も取り除く。maxLength は貼り付けた文章も上限で切る。
        送信の結果を待っている間は disabled ではなく readOnly にして、失敗したあとにそのまま Enter で送り直せるようフォーカスを残す
      */}
      <input
        ref={inputRef}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          // 日本語の変換を確定する Enter で送信しない。Safari は確定の Enter を isComposing が false、keyCode が 229 で送る
          if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229)) {
            event.preventDefault();
          }
        }}
        maxLength={EXCLAMATION_TEXT_MAX_LENGTH}
        readOnly={sending}
        aria-label="コメント"
        placeholder="コメントを入力"
        className="min-w-0 flex-1 bg-transparent text-base text-dark-text outline-none placeholder:text-neutral-400 read-only:opacity-50"
      />
      <span className="shrink-0 text-xs text-neutral-400">
        {text.length}/{EXCLAMATION_TEXT_MAX_LENGTH}
      </span>
      <button
        type="submit"
        disabled={sending}
        aria-label="送信"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-white disabled:opacity-50"
      >
        <IconArrowUp className="size-5" stroke={2} />
      </button>
      {status === "failed" && (
        <p
          role="alert"
          className="absolute top-full left-0 mt-2 rounded-[5px] bg-neutral-800 px-3 py-1 text-sm text-primary"
        >
          送信できませんでした
        </p>
      )}
    </form>
  );
}
