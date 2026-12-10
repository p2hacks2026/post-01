import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

// 参加リンクをクリップボードに入れるボタン。発表準備画面と発表者ツール画面で使い、見た目は使う側で決める。
// コピーしたときはアイコンを替え、できなかったときはボタンの上に知らせを出す
export function CopyJoinLinkButton({ joinUrl, className }: { joinUrl: string; className: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timeout.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    // TODO: コピーのフィードバックが決まったら、アイコンと表示時間を合わせる。
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setStatus("idle"), 2000);
  }

  return (
    <div className="relative">
      <button type="button" aria-label="参加リンクをコピー" className={className} onClick={copy}>
        {status === "copied" ? (
          <IconCheck aria-hidden="true" className="size-5.5" />
        ) : (
          <IconCopy aria-hidden="true" className="size-5.5" />
        )}
        参加リンク
      </button>
      <output
        className={
          status === "failed"
            ? "absolute right-0 bottom-full mb-1 w-max rounded bg-dark-surface px-2 text-sm text-dark-text"
            : "sr-only"
        }
      >
        {status === "copied" && "参加リンクをコピーしました"}
        {status === "failed" && "参加リンクをコピーできませんでした"}
      </output>
    </div>
  );
}
