import { formatJoinCode, normalizeJoinCode } from "@shared/join-code";
import { joinPath } from "@shared/paths";
import { QRCodeSVG } from "qrcode.react";

// 寸法は Figma のフレーム（1440×900）の px を、画面に収まるように同じ比で縮めた値にする
export function JoinInvitation({ joinOrigin, joinCode }: { joinOrigin: string; joinCode: string }) {
  const code = formatJoinCode(normalizeJoinCode(joinCode) ?? joinCode);
  const url = new URL(joinPath(code), joinOrigin);
  return (
    <div className="flex w-full items-center justify-center gap-[calc(96*var(--u))] [--u:min(100vw/1440,100dvh/900)]">
      {/* QR コードの周りの余白（クワイエットゾーン）は、規格どおり4セル分を白で取る */}
      <div className="size-[calc(360*var(--u))] shrink-0 overflow-hidden rounded-[calc(16*var(--u))]">
        <QRCodeSVG
          value={url.href}
          marginSize={4}
          title="参加リンクの QR コード"
          className="size-full"
        />
      </div>
      <div className="flex min-w-0 flex-col items-start gap-[calc(20*var(--u))] leading-[normal]">
        <h1 className="text-[calc(36*var(--u))] font-bold text-dark-text/70">参加コード</h1>
        {/* CSS の字間は最後の文字の後ろにも付くので、Figma と同じ幅になるよう右の余白で打ち消す */}
        <p className="-mr-[0.04em] text-[calc(168*var(--u))] leading-[1.1] font-extrabold tracking-[0.04em] whitespace-nowrap text-white">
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
