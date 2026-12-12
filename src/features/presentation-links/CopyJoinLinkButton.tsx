import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { motionClass } from "../../components/motion";

const COPIED_DISPLAY_MS = 2000;

const iconClass = `absolute inset-0 size-5.5 transition-[opacity,scale] ${motionClass}`;
const shownIconClass = "scale-100 opacity-100";
const hiddenIconClass = "scale-75 opacity-0";

type CopyJoinLinkButtonProps = {
  joinUrl: string;
  className: string;
  onCopyFailed: () => void;
};

// 見た目と、コピーできなかったときの知らせは使う側で決める
export function CopyJoinLinkButton({ joinUrl, className, onCopyFailed }: CopyJoinLinkButtonProps) {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timeout.current), []);

  async function copy() {
    window.clearTimeout(timeout.current);
    const succeeded = await navigator.clipboard.writeText(joinUrl).then(
      () => true,
      () => false,
    );
    setCopied(succeeded);
    if (!succeeded) {
      onCopyFailed();
      return;
    }
    timeout.current = window.setTimeout(() => setCopied(false), COPIED_DISPLAY_MS);
  }

  return (
    <>
      <button type="button" aria-label="参加リンクをコピー" className={className} onClick={copy}>
        <span aria-hidden="true" className="relative size-5.5 shrink-0">
          <IconCopy className={`${iconClass} ${copied ? hiddenIconClass : shownIconClass}`} />
          <IconCheck className={`${iconClass} ${copied ? shownIconClass : hiddenIconClass}`} />
        </span>
        参加リンク
      </button>
      <output className="sr-only">{copied && "参加リンクをコピーしました"}</output>
    </>
  );
}
