import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Notice } from "../../components/Notice";

const COPIED_DISPLAY_MS = 2000;
// 発表者ツール画面で操作が失敗したときの知らせと同じ長さにする
const FAILED_DISPLAY_MS = 5000;

// 参加リンクをクリップボードに入れるボタン。発表準備画面と発表者ツール画面で使い、見た目は使う側で決める。
// コピーしたときは2秒だけアイコンをチェックに替え、できなかったときは画面の上に知らせを出す
export function CopyJoinLinkButton({ joinUrl, className }: { joinUrl: string; className: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timeout.current), []);

  async function copy() {
    const copied = await navigator.clipboard.writeText(joinUrl).then(
      () => true,
      () => false,
    );
    setStatus(copied ? "copied" : "failed");
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(
      () => setStatus("idle"),
      copied ? COPIED_DISPLAY_MS : FAILED_DISPLAY_MS,
    );
  }

  return (
    <>
      <button type="button" aria-label="参加リンクをコピー" className={className} onClick={copy}>
        {status === "copied" ? (
          <IconCheck aria-hidden="true" className="size-5.5" />
        ) : (
          <IconCopy aria-hidden="true" className="size-5.5" />
        )}
        参加リンク
      </button>
      <output className="sr-only">{status === "copied" && "参加リンクをコピーしました"}</output>
      {status === "failed" && <Notice>参加リンクをコピーできませんでした</Notice>}
    </>
  );
}
