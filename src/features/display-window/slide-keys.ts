import { normalizeJoinCode } from "@shared/join-code";
import { useEffect, useEffectEvent, useRef } from "react";

export type SlideDirection = "previous" | "next";
export type SlideStep = SlideDirection | "first" | "last";

const DIRECTION_KEYS = {
  ArrowRight: "next",
  ArrowDown: "next",
  " ": "next",
  Enter: "next",
  PageDown: "next",
  ArrowLeft: "previous",
  ArrowUp: "previous",
  PageUp: "previous",
} as const;

type ScreenKeys = {
  steps: Readonly<Record<string, SlideStep>>;
  // ボタンにフォーカスがあるときはそのボタンを押させ、スライドを切り替えないキー
  buttonKeys: readonly string[];
};

const SLIDE_KEYS = {
  presenterTool: {
    steps: { ...DIRECTION_KEYS, Home: "first", End: "last" },
    buttonKeys: ["Enter"],
  },
  projection: { steps: DIRECTION_KEYS, buttonKeys: [] },
  comment: { steps: { ArrowRight: "next", " ": "next", ArrowLeft: "previous" }, buttonKeys: [] },
} as const satisfies Record<string, ScreenKeys>;

export type SlideKeys = keyof typeof SLIDE_KEYS;
type StepsOf<K extends SlideKeys> = (typeof SLIDE_KEYS)[K]["steps"];
export type SlideStepIn<K extends SlideKeys> = StepsOf<K>[keyof StepsOf<K>];

function isOnButton(target: EventTarget | null) {
  return target instanceof Element && target.closest("button") !== null;
}

// keys の画面でスライドを切り替えるキーなら切り替え方を返し、それ以外のキーと修飾キー付きのキーは null を返す
export function slideStepOf<K extends SlideKeys>(
  event: Pick<
    KeyboardEvent,
    "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "isComposing" | "target"
  >,
  keys: K,
): SlideStepIn<K> | null {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) {
    return null;
  }
  const { steps, buttonKeys }: ScreenKeys = SLIDE_KEYS[keys];
  if (!Object.hasOwn(steps, event.key)) return null;
  if (buttonKeys.includes(event.key) && isOnButton(event.target)) return null;
  return steps[event.key] as SlideStepIn<K>;
}

// 切り替え先のスライドの番号を返し、最初と最後より先と、今のスライドのままのときは null を返す
export function slideNumberAfter(
  step: SlideStep,
  slideNumber: number,
  lastSlideNumber: number,
): number | null {
  const target = {
    previous: slideNumber - 1,
    next: slideNumber + 1,
    first: 1,
    last: lastSlideNumber,
  }[step];
  return target < 1 || target > lastSlideNumber || target === slideNumber ? null : target;
}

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
