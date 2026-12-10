// アイコンの下の点の中心が、「！」を置いた位置になる。点の位置は下の img と span の大きさに合わせてある
export const COMMENT_MARKER_WIDTH = 60;
export const COMMENT_MARKER_DOT_CENTER_Y = 78;

export function CommentMarker({ iconSrc, color }: { iconSrc: string; color: string }) {
  return (
    <div className="relative h-[86px] w-[60px] shrink-0">
      <span
        aria-hidden="true"
        className="absolute top-[70px] left-[22px] size-4 rounded-full"
        style={{ backgroundColor: color }}
      />
      <img src={iconSrc} alt="" className="absolute top-0 left-0 size-[60px]" />
    </div>
  );
}
