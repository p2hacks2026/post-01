// 最小の幅は、開始前の文字と100分を超えた経過時間が縮まずに1行で収まる幅
const frameClass =
  "h-22 min-w-56 flex-1 rounded-xl border border-base-bg bg-dark-surface font-noto font-bold text-dark-text";

export type PresenterTimerProps = {
  // 開始前は null、計測中は「0:12」の形、状態が届く前は undefined で場所だけを空ける
  elapsedTime: string | null | undefined;
  onStart: () => void;
};

export function PresenterTimer({ elapsedTime, onStart }: PresenterTimerProps) {
  if (elapsedTime === null) {
    return (
      <button
        type="button"
        className={`${frameClass} cursor-pointer text-[26px] hover:border-dark-text focus-visible:outline-2 focus-visible:outline-secondary`}
        onClick={onStart}
      >
        発表計測スタート
      </button>
    );
  }
  return (
    <div className={`${frameClass} flex items-center justify-center leading-none`}>
      {elapsedTime !== undefined && (
        <span role="timer" aria-label="経過時間" className="text-[64px] tabular-nums">
          {elapsedTime}
        </span>
      )}
    </div>
  );
}
