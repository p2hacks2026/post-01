import { blankToNull } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import { IconArrowUp } from "@tabler/icons-react";
import { useRef, type RefObject } from "react";
import { replaceLineBreaks } from "../../components/single-line";
import { isSubmitKey } from "../../components/submit-key";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";

type CommentInputBarProps = {
  kindId: ExclamationKindId;
  value: string;
  maxLength?: number;
  onChange: (value: string) => void;
  onSubmit: () => void;
  sending?: boolean;
  failed?: boolean;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
};

// コメント欄のパネルの下部に常時出す入力欄。見た目は Figma の 1366:6731 / 1366:6973 に合わせる
export function CommentInputBar({
  kindId,
  value,
  maxLength = EXCLAMATION_TEXT_MAX_LENGTH,
  onChange,
  onSubmit,
  sending = false,
  failed = false,
  inputRef,
}: CommentInputBarProps) {
  const fallbackRef = useRef<HTMLTextAreaElement>(null);
  const resolvedRef = inputRef ?? fallbackRef;
  const over = value.length > maxLength;
  const canSubmit = !sending && !over && blankToNull(value) !== null;

  function submit() {
    if (!canSubmit) return;
    onSubmit();
  }

  return (
    <div className="w-full shrink-0">
      <div className="flex w-full items-end gap-2 rounded-[26px] bg-dark-bg py-1.5 pr-1.5 pl-3">
        <img
          src={EXCLAMATION_KIND_ICONS[kindId]}
          alt=""
          draggable={false}
          className="my-1.5 size-7 shrink-0 select-none"
        />
        {/* 裏の div と textarea を同じマスに重ねて、1 行のときは中央揃えの 40px、長い文章は折り返して伸ばす */}
        <div className="grid min-h-10 min-w-0 flex-1 items-center *:col-start-1 *:row-start-1 *:py-2 *:text-base/6 *:wrap-anywhere *:whitespace-pre-wrap">
          <div aria-hidden="true" className="pointer-events-none text-transparent">
            {value.slice(0, maxLength)}
            {over && (
              <mark className="bg-error/50 text-transparent">{value.slice(maxLength)}</mark>
            )}{" "}
          </div>
          <textarea
            ref={resolvedRef}
            rows={1}
            value={value}
            maxLength={maxLength}
            readOnly={sending}
            aria-busy={sending || undefined}
            onChange={(event) => onChange(replaceLineBreaks(event.target.value))}
            onKeyDown={(event) => {
              if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
              if (
                isSubmitKey({
                  key: event.key,
                  isComposing: event.nativeEvent.isComposing,
                  keyCode: event.keyCode,
                })
              ) {
                event.preventDefault();
                event.stopPropagation();
                submit();
                return;
              }
              if (
                event.key === "Escape" &&
                !event.nativeEvent.isComposing &&
                event.keyCode !== 229
              ) {
                event.preventDefault();
                event.stopPropagation();
                event.currentTarget.blur();
              }
            }}
            placeholder="コメントを入力"
            aria-label="コメント"
            autoComplete="off"
            className="relative resize-none overflow-hidden bg-transparent text-dark-text caret-dark-text outline-none placeholder:text-light-text-placeholder"
          />
        </div>
        <button
          type="button"
          aria-label="送信"
          aria-busy={sending || undefined}
          disabled={!canSubmit}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            submit();
            resolvedRef.current?.focus();
          }}
          className={`flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-dark-bg ${
            sending ? "opacity-70" : ""
          } ${canSubmit ? "cursor-pointer" : "cursor-default"}`}
        >
          <IconArrowUp className="size-6" stroke={2} />
        </button>
      </div>
      {failed && !sending && (
        <p role="alert" className="mt-1.5 px-3 text-xs/4 text-error">
          送信に失敗しました
        </p>
      )}
    </div>
  );
}
