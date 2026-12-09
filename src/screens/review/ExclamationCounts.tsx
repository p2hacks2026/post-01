import type { ExclamationKindId } from "@shared/exclamation-kinds";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { KINDS_IN_DISPLAY_ORDER } from "./kinds";

export function ExclamationCounts({ counts }: { counts: Record<ExclamationKindId, number> }) {
  return (
    <section
      aria-label="！の個数"
      className="flex h-40 items-center justify-center rounded-xl border border-dark-border bg-dark-surface px-12 py-4"
    >
      <ul className="flex items-end gap-7">
        {KINDS_IN_DISPLAY_ORDER.map((kind) => (
          <li key={kind.id} className="flex items-end gap-2.5">
            <img src={EXCLAMATION_KIND_ICONS[kind.id]} alt="" className="size-12" />
            <div className="flex w-20 flex-col items-center gap-1.5 font-bold">
              <span className="text-[40px] leading-none">{counts[kind.id]}</span>
              <span className="text-xs tracking-[0.01em]">{kind.name}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
