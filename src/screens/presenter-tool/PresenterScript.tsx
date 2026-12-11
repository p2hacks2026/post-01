import { useState } from "react";
import { hasScriptText } from "./script-text";

const SCRIPT_SIZES = ["small", "medium", "large"] as const;
type ScriptSize = (typeof SCRIPT_SIZES)[number];

const SCRIPT_SIZE_OPTIONS: Record<ScriptSize, { label: string; textClassName: string }> = {
  small: { label: "小", textClassName: "text-[18px]" },
  medium: { label: "標準", textClassName: "text-[22px]" },
  large: { label: "大", textClassName: "text-[26px]" },
};

type PresenterScriptProps = {
  script: string | undefined;
  slideNumber: number;
};

export function PresenterScript({ script, slideNumber }: PresenterScriptProps) {
  const [size, setSize] = useState<ScriptSize>("medium");

  return (
    <section
      aria-label="現在のスライドの台本"
      className="flex min-h-0 flex-1 flex-col rounded-xl border border-base-bg bg-dark-surface"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 px-5 pt-4 pb-2">
        <h2 className="font-noto text-xs leading-[1.18] font-bold">台本</h2>
        <fieldset
          aria-label="台本の文字サイズ"
          className="flex items-center gap-0.5 rounded-[7px] border border-dark-border bg-dark-bg p-0.5"
        >
          {SCRIPT_SIZES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={size === option}
              onClick={() => setSize(option)}
              className={`cursor-pointer rounded-[5px] px-2 py-1 text-xs leading-none font-bold transition-colors focus-visible:outline-2 focus-visible:outline-secondary ${
                size === option ? "bg-base-bg text-white" : "text-dark-text/60 hover:text-dark-text"
              }`}
            >
              {SCRIPT_SIZE_OPTIONS[option].label}
            </button>
          ))}
        </fieldset>
      </div>
      {hasScriptText(script) ? (
        <div
          key={slideNumber}
          className={`min-h-0 flex-1 overflow-y-auto px-5 pt-2 pb-5 leading-[1.75] font-bold tracking-[0.04em] wrap-anywhere whitespace-pre-wrap [line-break:strict] ${SCRIPT_SIZE_OPTIONS[size].textClassName}`}
        >
          {script}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center px-5 pb-5">
          <p className="text-sm text-dark-text/60">台本はありません</p>
        </div>
      )}
    </section>
  );
}
