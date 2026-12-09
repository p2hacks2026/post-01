import { IconArrowUp } from "@tabler/icons-react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { CommentMarker } from "./CommentMarker";
import { isSubmitKey } from "./submit-key";

type CommentInputProps = {
  side: "right" | "left";
  iconSrc: string;
  color: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
  onSubmit: () => void;
  // 送信の結果を待っている間は、入力と送信を止める
  sending: boolean;
  failed: boolean;
};

export function CommentInput({
  side,
  iconSrc,
  color,
  value,
  maxLength,
  onChange,
  onSubmit,
  sending,
  failed,
}: CommentInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const over = value.length > maxLength;
  const blocked = sending || over;

  // 長い文章を入力して横にスクロールしたとき、上限を超えた部分の強調を入力欄の文字に合わせる
  const syncScroll = () => {
    if (highlightRef.current && inputRef.current) {
      highlightRef.current.scrollLeft = inputRef.current.scrollLeft;
    }
  };
  useLayoutEffect(syncScroll, [value]);

  // 開いたときと、送信の結果が返って入力できるようになったときに、入力欄へフォーカスを移す
  useEffect(() => {
    if (!sending) inputRef.current?.focus();
  }, [sending]);

  const submit = () => {
    if (!blocked) onSubmit();
  };

  return (
    <div
      className={`flex w-max items-start gap-5 drop-shadow-[0_4px_2px_rgba(0,0,0,0.25)] ${side === "left" ? "flex-row-reverse" : ""}`}
    >
      <CommentMarker iconSrc={iconSrc} color={color} />
      <div
        // TODO: 送信の結果を待っている間の見た目は Figma で決まっていないので、仮に薄く出している
        className={`flex w-72 flex-col gap-1.5 rounded-[5px] bg-dark-surface pt-3.5 pr-4 pb-[11px] pl-6 ${sending ? "opacity-70" : ""}`}
      >
        <div className="flex h-8 items-center gap-1">
          <div className="relative h-8 min-w-0 flex-1">
            <div
              ref={highlightRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre text-transparent"
            >
              <span>
                {value.slice(0, maxLength)}
                <mark className="bg-error/50 text-transparent">{value.slice(maxLength)}</mark>
              </span>
            </div>
            <input
              ref={inputRef}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onScroll={syncScroll}
              onKeyDown={(event) => {
                if (
                  isSubmitKey({
                    key: event.key,
                    isComposing: event.nativeEvent.isComposing,
                    keyCode: event.keyCode,
                  })
                ) {
                  event.preventDefault();
                  submit();
                }
              }}
              disabled={sending}
              placeholder="コメントを入力"
              aria-label="コメント"
              autoComplete="off"
              className="relative h-full w-full bg-transparent text-dark-text caret-dark-text outline-none placeholder:text-light-text-placeholder"
            />
          </div>
          <button
            type="button"
            aria-label="送信"
            disabled={blocked}
            onClick={submit}
            className={`flex size-8 shrink-0 items-center justify-center rounded-full ${blocked ? "bg-base-bg text-dark-surface" : "text-white"}`}
            style={blocked ? undefined : { backgroundColor: color }}
          >
            <IconArrowUp size={24} stroke={2} />
          </button>
        </div>
        <div className="h-px bg-light-text-placeholder opacity-27" />
        <div className="flex h-4 items-center justify-between text-xs/4 text-light-text-placeholder">
          <span>文字数</span>
          <span>
            <span className={over ? "text-error" : undefined}>{value.length}</span> / {maxLength}
          </span>
        </div>
        {/* TODO: 送信に失敗したときの表示は Figma で決まっていないので、仮の文言と見た目にしている */}
        {failed && !sending && (
          <p role="alert" className="text-xs/4 text-error">
            送信に失敗しました
          </p>
        )}
      </div>
    </div>
  );
}
