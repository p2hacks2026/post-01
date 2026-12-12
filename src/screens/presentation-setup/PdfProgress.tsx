import { IconLoader2 } from "@tabler/icons-react";
import { type ImportProgress, importProgressPercent } from "./import-progress";

export type PdfProgressProps = {
  operation: "importing" | "replacing";
  progress?: ImportProgress;
};

export function PdfProgress(props: PdfProgressProps) {
  const { progress } = props;
  const label =
    props.operation === "importing" ? "PDF を取り込んでいます" : "PDF を差し替えています";
  const percent = progress && importProgressPercent(progress);

  return (
    <div className="flex w-full max-w-xl flex-col gap-2 px-2">
      <div className={`flex items-center gap-4 ${progress ? "justify-between" : "justify-center"}`}>
        <div className="flex items-center gap-2.5">
          <IconLoader2 aria-hidden="true" className="size-6 shrink-0 animate-spin text-primary" />
          <p className="text-xl font-bold">{label}</p>
        </div>
        {percent !== undefined && (
          <span className="text-xl font-bold tabular-nums">{percent}%</span>
        )}
      </div>
      {percent !== undefined && (
        <div
          // progress 要素はブラウザーごとの見た目が違い、幅の遷移も付かない
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
          role="progressbar"
          aria-label={label}
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 w-full overflow-hidden rounded-full bg-dark-border"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-150 motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
      {(progress || props.operation === "replacing") && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
          {progress && (
            <span className="text-dark-text-muted tabular-nums">
              画像作成 {progress.rendered} / {progress.total} ・ 画像送信 {progress.uploaded} /{" "}
              {progress.total}
            </span>
          )}
          {props.operation === "replacing" && (
            <p
              className={
                progress ? "text-dark-text-muted" : "w-full text-center text-dark-text-muted"
              }
            >
              差し替え中は台本を編集できません
            </p>
          )}
        </div>
      )}
    </div>
  );
}
