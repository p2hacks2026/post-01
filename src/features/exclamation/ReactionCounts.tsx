import type { ReactionCounts as Counts } from "@shared/exclamation";
import type { ExclamationKindId } from "@shared/exclamation-kinds";
import { EXCLAMATION_KIND_ICONS } from "./kind-icons";
import { orderedReactionCounts } from "./reaction-counts";

const NO_KINDS: ReadonlySet<ExclamationKindId> = new Set();

const chipClass =
  "flex items-center gap-1 rounded-md bg-base-bg py-0.75 pr-1.5 pl-0.75 text-xs text-dark-text";

// コメントに付いたリアクションの件数を、種類の定義の順に出す。0件の種類は出さず、どれも0件なら何も描かない
// onToggle を渡すと種類ごとに押せるようにし、mine の種類を枠で囲む
export function ReactionCounts({
  counts,
  mine = NO_KINDS,
  onToggle,
}: {
  counts: Counts;
  mine?: ReadonlySet<ExclamationKindId>;
  onToggle?: (kind: ExclamationKindId) => void;
}) {
  const items = orderedReactionCounts(counts);
  if (items.length === 0) return null;
  return (
    <ul aria-label="リアクションの件数" className="flex flex-wrap gap-1.5">
      {items.map(({ kind, count }) => {
        const icon = (
          <img src={EXCLAMATION_KIND_ICONS[kind.id]} alt={kind.name} className="size-5" />
        );
        const ring = mine.has(kind.id) ? "inset-ring-[1.5px] inset-ring-dark-text" : "";
        return (
          <li key={kind.id} className={onToggle === undefined ? `${chipClass} ${ring}` : "flex"}>
            {onToggle === undefined ? (
              <>
                {icon}
                {count}
              </>
            ) : (
              <button
                type="button"
                aria-pressed={mine.has(kind.id)}
                onClick={() => onToggle(kind.id)}
                className={`${chipClass} ${ring} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary`}
              >
                {icon}
                {count}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
