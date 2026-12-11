// スライドの一覧で、サムネイルの左に出すページ番号
export function SlideNumber({ number, selected }: { number: number; selected: boolean }) {
  return (
    <span
      className={`w-6 shrink-0 text-right text-xs font-bold ${selected ? "text-dark-text" : "text-dark-text-muted"}`}
    >
      {number}
    </span>
  );
}
