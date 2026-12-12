import type { ReactionCounts as Counts } from "@shared/exclamation";
import { EXCLAMATION_KINDS, type ExclamationKindId } from "@shared/exclamation-kinds";
import { Popover } from "@base-ui/react/popover";
import { EXCLAMATION_KIND_ICONS } from "../../features/exclamation/kind-icons";
import { ReactionCounts } from "../../features/exclamation/ReactionCounts";

type CommentReactionRowProps = {
  counts: Counts;
  mine: ReadonlySet<ExclamationKindId>;
  pickerOpen: boolean;
  onPickerOpenChange: (open: boolean) => void;
  // on が true なら付け、false なら外す
  onReact: (kind: ExclamationKindId, on: boolean) => void;
};

// コメント1件の、付いたリアクションの件数と、種類を選ぶ一覧を出す「！」ボタン
export function CommentReactionRow({
  counts,
  mine,
  pickerOpen,
  onPickerOpenChange,
  onReact,
}: CommentReactionRowProps) {
  // 一覧は付けるだけにし、外すのは枠の見えるチップに限る
  function pick(kind: ExclamationKindId) {
    if (!mine.has(kind)) onReact(kind, true);
    onPickerOpenChange(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <ReactionCounts
        counts={counts}
        mine={mine}
        onToggle={(kind) => onReact(kind, !mine.has(kind))}
      />
      {/* 外を押した1回目は一覧を閉じるだけにし、スライドを押しても入力の枠を開かない */}
      <Popover.Root modal open={pickerOpen} onOpenChange={onPickerOpenChange}>
        <Popover.Trigger
          aria-label="リアクションを付ける"
          data-onboarding="reaction"
          className="flex size-6.5 cursor-pointer items-center justify-center rounded-md text-sm font-bold text-light-border opacity-60 inset-ring-[1.5px] inset-ring-light-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
        >
          ！
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner
            side="top"
            align="center"
            sideOffset={6}
            collisionAvoidance={{ side: "shift", align: "shift", fallbackAxisSide: "none" }}
            className="z-30"
          >
            <Popover.Popup
              aria-label="リアクションの種類"
              className="flex gap-0.5 rounded-[18px] border border-[#4a4a52] bg-dark-bg p-1 shadow-[0_6px_16px_rgb(0_0_0/0.35)] outline-none"
            >
              {EXCLAMATION_KINDS.map((kind) => (
                <button
                  key={kind.id}
                  type="button"
                  aria-label={kind.name}
                  onClick={() => pick(kind.id)}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-secondary"
                >
                  <img src={EXCLAMATION_KIND_ICONS[kind.id]} alt="" className="size-7.5" />
                </button>
              ))}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
