import { formatJoinCode, normalizeJoinCode } from "@shared/join-code";
import { joinPath } from "@shared/paths";
import { QRCodeSVG } from "qrcode.react";
import { useLayoutEffect, useRef, useState } from "react";

// 参加コードの字間（em）。CSS の字間は最後の文字の後ろにも付くので、右の余白で打ち消して Figma と同じ幅にする
const CODE_TRACKING_EM = 0.04;

// 寸法は Figma のフレーム（1440×900）の px を、画面に収まるように同じ比で縮めた値にする
export function JoinInvitation({ joinOrigin, joinCode }: { joinOrigin: string; joinCode: string }) {
  const code = formatJoinCode(normalizeJoinCode(joinCode) ?? joinCode);
  const url = new URL(joinPath(code), joinOrigin);
  const codeWidthEm = useWidthInEm(code);
  return (
    <div className="flex w-[calc(1440*var(--u))] items-center gap-[calc(96*var(--u))] px-[calc(32.5*var(--u))] [--u:min(100vw/1440,100dvh/900)]">
      {/* QR コードの周りの余白（クワイエットゾーン）は、規格どおり4セル分を白で取る */}
      <div className="size-[calc(360*var(--u))] shrink-0 overflow-hidden rounded-[calc(16*var(--u))]">
        <QRCodeSVG
          value={url.href}
          marginSize={4}
          title="参加リンクの QR コード"
          className="size-full"
        />
      </div>
      <div className="[container-type:inline-size] flex min-w-0 flex-1 flex-col items-start gap-[calc(20*var(--u))] leading-[normal]">
        <h1 className="text-[calc(36*var(--u))] font-bold text-dark-text/70">参加コード</h1>
        {/* W や M を含む参加コードは Figma の「ABC-DEF」より幅を取るので、列の幅に収まるまで文字を小さくする */}
        <p
          ref={codeWidthEm.ref}
          className="leading-[1.1] font-extrabold whitespace-nowrap text-white"
          style={{
            fontSize:
              codeWidthEm.value === null
                ? "calc(168 * var(--u))"
                : `min(calc(168 * var(--u)), calc(100cqw / ${codeWidthEm.value - CODE_TRACKING_EM}))`,
            letterSpacing: `${CODE_TRACKING_EM}em`,
            marginRight: `${-CODE_TRACKING_EM}em`,
          }}
        >
          {code}
        </p>
        <p className="text-[calc(40*var(--u))] wrap-anywhere text-dark-text/85">
          {url.origin}
          <wbr />
          <span className="whitespace-nowrap">{url.pathname}</span>
        </p>
      </div>
    </div>
  );
}

// 文字の幅を文字の大きさで割った値は、文字の大きさを変えても変わらない。フォントを読み込んだあとに測り直す
function useWidthInEm(text: string) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [value, setValue] = useState<number | null>(null);
  useLayoutEffect(() => {
    const element = ref.current!;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const { fontSize } = getComputedStyle(element);
      setValue(element.getBoundingClientRect().width / Number.parseFloat(fontSize));
    };
    measure();
    void document.fonts.ready.then(measure);
    return () => {
      cancelled = true;
    };
  }, [text]);
  return { ref, value };
}
