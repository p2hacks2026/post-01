import { normalizeJoinCode } from "@shared/join-code";
import { useEffect, useEffectEvent, useRef } from "react";

export type SlideDirection = "previous" | "next";

// スライドを切り替えるキーなら向きを返し、それ以外のキーと修飾キー付きのキーは null を返す
export function slideDirectionOf(
  event: Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "isComposing">,
): SlideDirection | null {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) {
    return null;
  }
  switch (event.key) {
    case "ArrowLeft":
      return "previous";
    case "ArrowRight":
    case " ":
      return "next";
    default:
      return null;
  }
}

// 表示用 URL の参加コードは、小文字やハイフン入りで打たれていることがある
function channelName(joinCode: string) {
  return `post-slide-keys:${normalizeJoinCode(joinCode) ?? joinCode}`;
}

function isSlideDirection(data: unknown): data is SlideDirection {
  return data === "previous" || data === "next";
}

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
