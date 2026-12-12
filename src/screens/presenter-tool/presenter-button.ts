import { cva } from "class-variance-authority";

// 発表者ツールの「参加リンク」「終了」「発表メニュー」ボタンの見た目
export const presenterButton = cva(
  "flex h-10 cursor-pointer items-center justify-center gap-2.5 rounded-[7px] border p-2 font-bold text-white focus-visible:outline-2 focus-visible:outline-secondary",
  {
    variants: {
      tone: {
        default: "border-dark-border bg-dark-surface hover:border-dark-text",
        danger: "border-primary/50 bg-primary/25 hover:border-primary/80 hover:bg-primary/35",
      },
    },
    defaultVariants: {
      tone: "default",
    },
  },
);
