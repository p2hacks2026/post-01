// Figma の共通モーダルのカードと、その中の入力欄の見た目
export const cardClass =
  "w-130 rounded-xl border border-dark-border bg-dark-surface p-12 text-dark-text antialiased";

// LINE Seed JP は、フォントが持つ下方向の寸法より g や p が下に伸びる。行の高さを normal にすると、
// input がその寸法で文字を切るので、行の高さを広げ、広げた分だけ上下の余白を減らして高さを保つ
export const cardInputClass =
  "rounded-lg border-2 border-dark-border bg-dark-bg px-4 py-3 text-xl/[1.5] placeholder:text-dark-text-muted";
