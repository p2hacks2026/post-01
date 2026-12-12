import { IconArrowDown } from "@tabler/icons-react";

type ReturnToLatestButtonProps = {
  // 前のスライドに戻っている間や入力中に発表者がスライドを切り替えたか
  hasUpdate: boolean;
  onClick: () => void;
};

// 種類のバーの右に出す「最新のスライドに戻る」ボタン（Figma 1366:7219）
export function ReturnToLatestButton({ hasUpdate, onClick }: ReturnToLatestButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={hasUpdate ? "最新のスライドに戻る（更新があります）" : undefined}
      className="relative inline-flex h-8 w-48 cursor-pointer items-center gap-1.5 rounded-full bg-dark-text pr-4 pl-3.5 text-sm font-bold whitespace-nowrap text-dark-bg hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-text"
    >
      <IconArrowDown className="size-4" aria-hidden="true" />
      最新のスライドに戻る
      {hasUpdate && (
        <span
          aria-hidden="true"
          className="absolute -top-[3px] -right-1 size-3 rounded-full border border-dark-bg bg-primary"
        />
      )}
    </button>
  );
}
