import type { ConnectionStatus } from "./connection";

// TODO: デザインが決まるまでの仮の見た目
export function ConnectionLostNotice({ status }: { status: ConnectionStatus }) {
  if (status !== "reconnecting") return null;
  return (
    <output className="fixed inset-x-0 top-0 z-50 bg-light-text py-2 text-center text-sm text-light-bg">
      通信が切れています。つなぎ直しています…
    </output>
  );
}
