import { CommentMarker } from "./CommentMarker";

type CommentBubbleProps = {
  side: "right" | "left";
  iconSrc: string;
  color: string;
  text: string;
  // アイコンと点の場所は取ったまま、描かない。呼び出し側が同じ場所にキャラクターを出しているときに使う
  markerHidden?: boolean;
};

export function CommentBubble({
  side,
  iconSrc,
  color,
  text,
  markerHidden = false,
}: CommentBubbleProps) {
  return (
    <div
      className={`flex w-max items-start gap-5 drop-shadow-[0_4px_2px_rgba(0,0,0,0.25)] ${side === "left" ? "flex-row-reverse" : ""}`}
    >
      <div className={markerHidden ? "invisible" : undefined}>
        <CommentMarker iconSrc={iconSrc} color={color} />
      </div>
      {/* TODO: 1行に収まらない文章の扱いは決まっていないので、仮に400pxで折り返す */}
      <p className="flex min-h-15 max-w-100 items-center rounded-[5px] bg-dark-surface py-3 pr-4 pl-6 leading-8 wrap-anywhere text-dark-text">
        {text}
      </p>
    </div>
  );
}
