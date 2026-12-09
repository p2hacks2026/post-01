import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";

type KindBarProps = {
  selectedId: ExclamationKindId;
  onSelect: (id: ExclamationKindId) => void;
  disabled: boolean;
};

export function KindBar({ selectedId, onSelect, disabled }: KindBarProps) {
  return (
    <div className="flex w-85 items-center justify-center gap-1.5 rounded-3xl bg-dark-surface px-2 pt-2 pb-1">
      {EXCLAMATION_KINDS.map((kind) => {
        const selected = kind.id === selectedId;
        return (
          <button
            key={kind.id}
            type="button"
            aria-label={kind.name}
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onSelect(kind.id)}
            className={
              selected
                ? "flex min-w-px flex-1 flex-col items-center gap-[7px] rounded-tl-[17px] rounded-tr-[5px] rounded-br-[5px] rounded-bl-[20px] bg-base-bg px-1 pt-[7px] pb-0.5"
                : "flex h-14 w-12 shrink-0 items-start justify-center rounded-[14px] p-1"
            }
          >
            <img src={EXCLAMATION_KIND_ICONS[kind.id]} alt="" className="size-10" />
            {selected && (
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full"
                style={{ backgroundColor: kind.color }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
