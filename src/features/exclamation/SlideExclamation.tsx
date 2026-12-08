import type { Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS } from "@shared/exclamation-kinds";
import { useState } from "react";
import { ExclamationMarker } from "./ExclamationMarker";

type Props = {
  exclamation: Exclamation;
  // カーソルを載せていなくても吹き出しを出す（押したとき、送った直後）
  bubbleOpen: boolean;
  onPress: () => void;
};

export function SlideExclamation({ exclamation, bubbleOpen, onPress }: Props) {
  const [hovered, setHovered] = useState(false);
  const { text } = exclamation;
  const kindName = EXCLAMATION_KINDS.find((kind) => kind.id === exclamation.kind)?.name;

  return (
    <ExclamationMarker
      position={exclamation.position}
      kind={exclamation.kind}
      panel={
        text !== null && (hovered || bubbleOpen) ? (
          // 100 文字の文章は 1 行に収まらないので、入力欄と同じ幅で折り返す。デザインは 1 行の形しかない
          <p className="flex min-h-15 w-max max-w-72 items-center rounded-[5px] bg-neutral-800 py-3 pr-4 pl-6 text-base wrap-anywhere text-dark-text">
            {text}
          </p>
        ) : null
      }
      button={{
        "aria-label": text === null ? kindName : `${kindName} ${text}`,
        onClick: onPress,
        onPointerEnter: () => setHovered(true),
        onPointerLeave: () => setHovered(false),
      }}
    />
  );
}
