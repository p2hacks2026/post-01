import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { useState } from "react";
import { ANIMATION_SQUARE_WIDTH } from "../../features/exclamation/kind-animations";
import {
  BAR_ANIMATION_SQUARE_ORIGIN,
  EXCLAMATION_KIND_BAR_ANIMATIONS,
} from "../../features/exclamation/kind-bar-animations";
import { KindAnimation } from "../../features/exclamation/KindAnimation";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";

const ICON_SIZE = 40;

// JSON に描かれた四角を、アイコンの場所に重ねる。飾りはアイコンの外にはみ出す
function animationStyle(kind: ExclamationKindId) {
  const scale = ICON_SIZE / ANIMATION_SQUARE_WIDTH;
  const { w, h } = EXCLAMATION_KIND_BAR_ANIMATIONS[kind];
  return {
    position: "absolute",
    left: -BAR_ANIMATION_SQUARE_ORIGIN.x * scale,
    top: -BAR_ANIMATION_SQUARE_ORIGIN.y * scale,
    width: w * scale,
    height: h * scale,
    pointerEvents: "none",
  } as const;
}

type KindBarProps = {
  selectedId: ExclamationKindId;
  onSelect: (id: ExclamationKindId) => void;
  disabled: boolean;
};

export function KindBar({ selectedId, onSelect, disabled }: KindBarProps) {
  // 最後にアニメーションを始めた種類と、始めた回数。回数が 0 の間は、どの種類も再生していない
  const [played, setPlayed] = useState({ id: selectedId, count: 0 });
  // キー操作などで選んでいる種類が替わったときも、選んだ種類で再生する
  if (played.id !== selectedId) setPlayed({ id: selectedId, count: played.count + 1 });

  return (
    <div className="flex w-85 items-center justify-center gap-1.5 rounded-3xl bg-dark-surface p-2">
      {EXCLAMATION_KINDS.map((kind, index) => {
        const selected = kind.id === selectedId;
        const playing = selected && played.count > 0;
        // 選択中の板は、両端ではバーの角の丸みに合わせる
        const corners =
          index === 0
            ? "rounded-tl-[17px] rounded-tr-[5px] rounded-br-[5px] rounded-bl-[20px]"
            : index === EXCLAMATION_KINDS.length - 1
              ? "rounded-tl-[5px] rounded-tr-[17px] rounded-br-[20px] rounded-bl-[5px]"
              : "rounded-[5px]";
        return (
          <button
            key={kind.id}
            type="button"
            aria-label={kind.name}
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => {
              // 選んでいる種類を押したときは selectedId が替わらないので、ここで始め直す
              if (selected) setPlayed({ id: kind.id, count: played.count + 1 });
              onSelect(kind.id);
            }}
            // 選択が変わってもアイコンが動かないよう、どのボタンも同じ大きさにし、点の場所も取っておく
            className={`flex min-w-px flex-1 flex-col items-center gap-[7px] px-1 pt-[7px] pb-0.5 ${corners} ${selected ? "bg-base-bg" : ""}`}
          >
            <span className="relative size-10">
              {/* JSON の最初と最後のコマはアイコンと同じ絵なので、Lottie を出している間はアイコンを描かない */}
              <img
                src={EXCLAMATION_KIND_ICONS[kind.id]}
                alt=""
                className={`size-10 ${playing ? "invisible" : ""}`}
              />
              {playing && (
                <KindAnimation
                  key={played.count}
                  kind={kind.id}
                  animations={EXCLAMATION_KIND_BAR_ANIMATIONS}
                  style={animationStyle(kind.id)}
                />
              )}
            </span>
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full"
              style={selected ? { backgroundColor: kind.color } : undefined}
            />
          </button>
        );
      })}
    </div>
  );
}
