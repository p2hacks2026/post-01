import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Notice, NOTICE_DISPLAY_MS } from "../../components/Notice";

const COPIED_DISPLAY_MS = 2000;

// 見た目は使う側で決める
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
      copied ? COPIED_DISPLAY_MS : NOTICE_DISPLAY_MS,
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
