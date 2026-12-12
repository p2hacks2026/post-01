import type { ReactionCounts as Counts } from "@shared/exclamation";
import { EXCLAMATION_KIND_ICONS } from "./kind-icons";
import { orderedReactionCounts } from "./reaction-counts";

// コメントに付いたリアクションの件数を、種類の定義の順に出す。0件の種類は出さず、どれも0件なら何も描かない
export function ReactionCounts({ counts }: { counts: Counts }) {
  const items = orderedReactionCounts(counts);
  if (items.length === 0) return null;
  return (
    <ul aria-label="リアクションの件数" className="flex flex-wrap gap-1.5">
      {items.map(({ kind, count }) => (
        <li
          key={kind.id}
          className="flex items-center gap-1 rounded-md bg-base-bg py-0.75 pr-1.5 pl-0.75 text-xs text-dark-text"
        >
          <img src={EXCLAMATION_KIND_ICONS[kind.id]} alt={kind.name} className="size-5" />
          {count}
        </li>
      ))}
    </ul>
  );
}
