import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";

type KindBarProps = {
  selectedId: ExclamationKindId;
  onSelect: (id: ExclamationKindId) => void;
  disabled?: boolean;
};

export function KindBar({ selectedId, onSelect, disabled = false }: KindBarProps) {
  return (
    <div className="flex w-max items-center justify-center gap-1 rounded-3xl bg-dark-surface px-2 pt-2 pb-1 drop-shadow-[0_8px_8px_rgb(0_0_0/0.36)]">
      {EXCLAMATION_KINDS.map((kind, index) => {
        const selected = kind.id === selectedId;
        const shortcut = String(index + 1);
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
            aria-keyshortcuts={shortcut}
            disabled={disabled}
            onClick={() => onSelect(kind.id)}
            // 選択が変わってもアイコンが動かないよう、どのボタンも同じ大きさにし、点の場所も取っておく
            className={`flex w-14 shrink-0 flex-col items-center gap-[7px] px-2 pt-2 pb-1 ${corners} ${selected ? "bg-base-bg" : ""}`}
          >
            <span className="relative block size-10">
              <img
                src={EXCLAMATION_KIND_ICONS[kind.id]}
                alt=""
                draggable={false}
                className="size-10 select-none"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-[5px] -left-[5px] flex size-[14px] items-center justify-center rounded-[4px] bg-dark-bg text-[9px] leading-none font-bold text-dark-text"
              >
                {shortcut}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full"
              style={selected ? { backgroundColor: kind.color } : undefined}
            />
          </button>
        );
      })}
    </div>
  );
}
