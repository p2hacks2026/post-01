import { IconLoader2 } from "@tabler/icons-react";
import { type ImportProgress, importProgressPercent } from "./import-progress";

type PdfProgressVariant = "drop-area" | "below-slide" | "inline";

const VARIANT_STYLES: Record<
  PdfProgressVariant,
  {
    spinner: string;
    label: string;
    percent: string;
    track: string;
  }
> = {
  "drop-area": {
    spinner: "size-20 animate-spin text-primary",
    label: "text-xl font-bold",
    percent: "text-sm font-bold text-dark-text tabular-nums",
    track: "h-2.5",
  },
  "below-slide": {
    spinner: "size-6 shrink-0 animate-spin text-primary",
    label: "text-xl font-bold",
    percent: "text-xl font-bold tabular-nums",
    track: "h-2",
  },
  inline: {
    spinner: "size-4 shrink-0 animate-spin text-primary",
    label: "text-sm font-bold text-dark-text",
    percent: "text-sm font-bold text-dark-text tabular-nums",
    track: "h-1.5",
  },
};

function ProgressCounts({ progress }: { progress: ImportProgress }) {
  return (
    <span className="text-sm text-dark-text-muted tabular-nums">
      画像作成 {progress.rendered} / {progress.total} ・ 画像送信 {progress.uploaded} /{" "}
      {progress.total}
    </span>
  );
}

function ProgressBar({
  label,
  percent,
  trackClass,
}: {
  label: string;
  percent: number;
  trackClass: string;
}) {
  return (
    <div
      // progress 要素はブラウザーごとの見た目が違い、幅の遷移も付かない
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`${trackClass} w-full overflow-hidden rounded-full bg-dark-border`}
    >
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-150 motion-reduce:transition-none"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export function PdfProgress({
  variant,
  label,
  labelId,
  progress,
}: {
  variant: PdfProgressVariant;
  label: string;
  labelId?: string;
  progress?: ImportProgress;
}) {
  const styles = VARIANT_STYLES[variant];
  const percent = progress ? importProgressPercent(progress) : undefined;

  if (variant === "drop-area") {
    return (
      <>
        <IconLoader2 aria-hidden="true" className={styles.spinner} />
        <p id={labelId} className={styles.label}>
          {label}
        </p>
        {progress && percent !== undefined && (
          <div className="flex w-full max-w-md flex-col gap-2 px-4">
            <ProgressBar label={label} percent={percent} trackClass={styles.track} />
            <div className="flex items-center justify-between gap-4">
              <ProgressCounts progress={progress} />
              <span className={styles.percent}>{percent}%</span>
            </div>
          </div>
        )}
      </>
    );
  }

  if (variant === "below-slide") {
    return (
      <div className="flex w-full max-w-xl flex-col gap-2 px-2">
        <div
          className={`flex items-center gap-4 ${progress ? "justify-between" : "justify-center"}`}
        >
          <div className="flex items-center gap-2.5">
            <IconLoader2 aria-hidden="true" className={styles.spinner} />
            <p id={labelId} className={styles.label}>
              {label}
            </p>
          </div>
          {percent !== undefined && <span className={styles.percent}>{percent}%</span>}
        </div>
        {progress && percent !== undefined && (
          <>
            <ProgressBar label={label} percent={percent} trackClass={styles.track} />
            <ProgressCounts progress={progress} />
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex items-center gap-2">
          <IconLoader2 aria-hidden="true" className={styles.spinner} />
          <p id={labelId} className={styles.label}>
            {label}
          </p>
        </div>
        {progress && percent !== undefined && (
          <div className="flex items-center gap-3">
            <ProgressCounts progress={progress} />
            <span className={styles.percent}>{percent}%</span>
          </div>
        )}
      </div>
      {percent !== undefined && (
        <ProgressBar label={label} percent={percent} trackClass={styles.track} />
      )}
    </div>
  );
}
