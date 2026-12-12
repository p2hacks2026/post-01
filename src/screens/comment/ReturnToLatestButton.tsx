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
      className={`inline-flex cursor-pointer items-center gap-2 rounded-full bg-dark-text py-2 shadow-[0_6px_16px_0_rgba(0,0,0,0.35)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-text active:opacity-80 ${
        hasUpdate ? "pr-2 pl-4" : "px-4"
      }`}
    >
      <span className="text-[14px] leading-normal font-bold whitespace-nowrap text-dark-bg">
        最新のスライドに戻る
      </span>
      {hasUpdate && (
        <span className="rounded-full bg-primary px-2 py-0.5 text-[12px] leading-normal font-bold whitespace-nowrap text-white">
          更新があります
        </span>
      )}
    </button>
  );
}
