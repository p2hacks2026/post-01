import { cva } from "class-variance-authority";

// 発表者ツールの「参加リンク」「終了」「発表メニュー」ボタンの見た目
export const presenterButton = cva(
  "flex h-10 cursor-pointer items-center justify-center gap-2.5 rounded-[7px] p-2 font-bold text-white focus-visible:outline-2 focus-visible:outline-secondary",
  {
    variants: {
      tone: {
        default: "border border-dark-border bg-dark-surface hover:border-dark-text",
        danger: "bg-primary hover:brightness-110",
      },
    },
    defaultVariants: {
      tone: "default",
    },
  },
);
