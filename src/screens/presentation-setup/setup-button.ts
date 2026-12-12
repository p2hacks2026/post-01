import { hoverMotionClass } from "../../components/motion";

// 発表準備画面の「発表を開始」「参加リンク」などのボタンの見た目
export const setupButtonClass = `flex h-10 cursor-pointer items-center gap-2.5 rounded-[7px] border border-dark-border bg-dark-surface p-2 font-bold hover:border-dark-text focus-visible:outline-2 focus-visible:outline-secondary disabled:cursor-default disabled:opacity-40 disabled:hover:border-dark-border ${hoverMotionClass}`;
