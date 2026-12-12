import { IconMinus, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import {
  DEFAULT_SCRIPT_FONT_SIZE,
  MAX_SCRIPT_FONT_SIZE,
  MIN_SCRIPT_FONT_SIZE,
  stepScriptFontSize,
} from "./script-font-size";
import { hasScriptText } from "./script-text";

type PresenterScriptProps = {
  script: string | undefined;
  slideNumber: number;
};

const stepButtonClass =
  "flex size-6 cursor-pointer items-center justify-center rounded-[5px] text-dark-text transition-colors hover:bg-base-bg/60 focus-visible:outline-2 focus-visible:outline-secondary disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent";

export function PresenterScript({ script, slideNumber }: PresenterScriptProps) {
  const [fontSize, setFontSize] = useState(DEFAULT_SCRIPT_FONT_SIZE);

  return (
    <section
      aria-label="現在のスライドの台本"
      className="flex min-h-0 flex-1 flex-col gap-3 rounded-xl border border-base-bg bg-dark-surface p-4"
    >
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="font-noto text-xs leading-[1.18] font-bold">台本</h2>
        <fieldset
          aria-label="台本の文字サイズ"
          className="flex items-center gap-0.5 rounded-[7px] border border-base-bg bg-dark-surface p-0.5"
        >
          <button
            type="button"
            aria-label="文字を小さくする"
            disabled={fontSize <= MIN_SCRIPT_FONT_SIZE}
            onClick={() => setFontSize((current) => stepScriptFontSize(current, "decrease"))}
            className={stepButtonClass}
          >
            <IconMinus aria-hidden="true" className="size-3.5" />
          </button>
          <span className="min-w-6 text-center text-xs leading-none font-bold tabular-nums">
            {fontSize}
          </span>
          <button
            type="button"
            aria-label="文字を大きくする"
            disabled={fontSize >= MAX_SCRIPT_FONT_SIZE}
            onClick={() => setFontSize((current) => stepScriptFontSize(current, "increase"))}
            className={stepButtonClass}
          >
            <IconPlus aria-hidden="true" className="size-3.5" />
          </button>
        </fieldset>
      </div>
      {hasScriptText(script) ? (
        <div
          key={slideNumber}
          style={{ fontSize }}
          className="min-h-0 flex-1 overflow-y-auto leading-[1.75] font-bold tracking-[0.04em] wrap-anywhere whitespace-pre-wrap [line-break:strict]"
        >
          {script}
        </div>
      ) : (
        <p className="text-sm text-dark-text/60">台本はありません</p>
      )}
    </section>
  );
}
