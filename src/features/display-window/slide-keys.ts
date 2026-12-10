import { normalizeJoinCode } from "@shared/join-code";
import { useEffect, useEffectEvent, useRef } from "react";

// 発表画面のウィンドウで押したスライドの切り替えのキーを、同じブラウザで開いている発表者ツール画面に伝える。
// BroadcastChannel は同じブラウザの同じオリジンにしか届かないので、表示用 URL を別のブラウザで開いても切り替えられない。
export type SlideDirection = "previous" | "next";

// 表示用 URL の参加コードは、小文字やハイフン入りで打たれていることがある
function channelName(joinCode: string) {
  return `post-slide-keys:${normalizeJoinCode(joinCode) ?? joinCode}`;
}

function isSlideDirection(data: unknown): data is SlideDirection {
  return data === "previous" || data === "next";
}

// 発表画面のウィンドウで使う。返す関数で、押したキーの向きを送る
export function useSlideKeySender(joinCode: string): (direction: SlideDirection) => void {
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    const opened = new BroadcastChannel(channelName(joinCode));
    channel.current = opened;
    return () => {
      opened.close();
      channel.current = null;
    };
  }, [joinCode]);
  return (direction) => channel.current?.postMessage(direction);
}

// 発表者ツール画面で使う。発表画面のウィンドウでキーが押されるたびに onSlideKey を呼ぶ
export function useSlideKeyListener(
  joinCode: string,
  onSlideKey: (direction: SlideDirection) => void,
) {
  const handle = useEffectEvent(onSlideKey);
  useEffect(() => {
    const channel = new BroadcastChannel(channelName(joinCode));
    channel.onmessage = (event: MessageEvent<unknown>) => {
      if (isSlideDirection(event.data)) handle(event.data);
    };
    return () => channel.close();
  }, [joinCode]);
}
