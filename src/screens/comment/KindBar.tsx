import {
  EXCLAMATION_KINDS,
  type ExclamationKind,
  type ExclamationKindId,
  getExclamationKind,
} from "@shared/exclamation-kinds";
import { useState } from "react";
import {
  ANIMATION_SQUARE_WIDTH,
  animationDurationMs,
} from "../../features/exclamation/kind-animations";
import {
  BAR_ANIMATION_SQUARE_ORIGIN,
  EXCLAMATION_KIND_BAR_ANIMATIONS,
} from "../../features/exclamation/kind-bar-animations";
import { KindAnimation } from "../../features/exclamation/KindAnimation";
import "../../features/exclamation/kind-name.css";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";

const ICON_SIZE = 40;
// キャラクターを並べる間隔で、選択中の板の幅でもある
const KIND_WIDTH = 56;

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
  disabled?: boolean;
};

export function KindBar({ selectedId, onSelect, disabled = false }: KindBarProps) {
  const selectedIndex = EXCLAMATION_KINDS.findIndex((kind) => kind.id === selectedId);
  // 選択中の板は、両端ではバーの角の丸みに合わせる。
  // Figma のフレームは板の下の余白が 4px だが、上と左の 8px にそろえている
  const corners =
    selectedIndex === 0
      ? "rounded-tl-[17px] rounded-tr-[5px] rounded-br-[5px] rounded-bl-[17px]"
      : selectedIndex === EXCLAMATION_KINDS.length - 1
        ? "rounded-tl-[5px] rounded-tr-[17px] rounded-br-[17px] rounded-bl-[5px]"
        : "rounded-[5px]";

  return (
    <div
      data-onboarding="kind-bar"
      className="relative flex w-max items-start rounded-3xl bg-dark-surface p-2 shadow-[0_8px_8px_rgb(0_0_0/0.36)]"
    >
      {/* 選択中の板と点は1つだけ置き、選び直すと新しい種類へ横に動かす */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-2 bottom-2 left-2 flex flex-col items-center justify-end bg-base-bg pb-1 transition-[translate,border-radius] duration-200 ease-out ${corners}`}
        style={{ width: KIND_WIDTH, translate: `${selectedIndex * 100}% 0` }}
      >
        <span
          className="size-[10.667px] rounded-full transition-colors duration-200 ease-out"
          style={{ backgroundColor: getExclamationKind(selectedId).color }}
        />
      </span>
      {EXCLAMATION_KINDS.map((kind, index) => (
        <KindButton
          key={kind.id}
          kind={kind}
          shortcut={String(index + 1)}
          selected={kind.id === selectedId}
          disabled={disabled}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

function KindButton({
  kind,
  shortcut,
  selected,
  disabled,
  onSelect,
}: {
  kind: ExclamationKind;
  shortcut: string;
  selected: boolean;
  disabled: boolean;
  onSelect: (id: ExclamationKindId) => void;
}) {
  // null の間は再生していない。再生している途中で play を呼んでも、始め直さない。
  // nameHidden は、再生の途中でカーソルを外して名前を隠したかどうか
  const [playback, setPlayback] = useState<{ nameHidden: boolean } | null>(null);
  const play = () => setPlayback((current) => current ?? { nameHidden: false });
  // キー操作などで選ばれたときも再生する
  const [wasSelected, setWasSelected] = useState(selected);
  if (wasSelected !== selected) {
    setWasSelected(selected);
    if (selected) play();
  }

  return (
    <button
      type="button"
      aria-label={kind.name}
      aria-pressed={selected}
      aria-keyshortcuts={shortcut}
      disabled={disabled}
      onPointerEnter={() => {
        // 再生している途中で乗せ直したときは、始め直さずに名前だけ戻す
        setPlayback({ nameHidden: false });
      }}
      onPointerLeave={() => setPlayback((current) => current && { nameHidden: true })}
      onClick={() => {
        // 選んでいる種類を押したときは selected が替わらないので、ここで再生する
        play();
        onSelect(kind.id);
      }}
      // 下の余白は、選択中の板の中の点（間 6.667px、点 10.667px、下 4px）の分
      className="relative shrink-0 cursor-pointer px-2 pt-2 pb-[21.333px]"
      style={{ width: KIND_WIDTH }}
    >
      <span className="relative block size-10">
        {/* JSON の最初と最後のコマはアイコンと同じ絵なので、Lottie を出している間はアイコンを描かない */}
        <img
          src={EXCLAMATION_KIND_ICONS[kind.id]}
          alt=""
          draggable={false}
          className={`size-10 select-none ${playback ? "invisible" : ""}`}
        />
        {playback && (
          <>
            <KindAnimation
              kind={kind.id}
              animations={EXCLAMATION_KIND_BAR_ANIMATIONS}
              onComplete={() => setPlayback(null)}
              style={animationStyle(kind.id)}
            />
            {/* 名前は消さずに隠し、乗せ直したときにアニメーションの進み具合と合うようにする */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-full left-1/2 mb-5 -translate-x-1/2 text-xs leading-[13.5px] font-bold whitespace-nowrap ${playback.nameHidden ? "invisible" : ""}`}
              style={{
                color: kind.color,
                animation: `kind-name ${animationDurationMs(kind.id, EXCLAMATION_KIND_BAR_ANIMATIONS)}ms linear both`,
              }}
            >
              {kind.name}
            </span>
          </>
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-[5px] -left-[5px] flex size-[14px] items-center justify-center rounded-[4px] bg-dark-bg text-[9px] leading-none font-bold text-dark-text"
        >
          {shortcut}
        </span>
      </span>
    </button>
  );
}
