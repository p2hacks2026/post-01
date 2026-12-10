// アイコンの下の点の中心が、「！」を置いた位置になる。点の位置は下の img と span の大きさに合わせてある
export const COMMENT_MARKER_WIDTH = 60;
export const COMMENT_MARKER_DOT_CENTER_Y = 78;

type CommentMarkerProps = {
  iconSrc: string;
  color: string;
  // 幅を変えても、アイコンと点の大きさと間隔は幅に比例して変わる。既定はコメント画面の 60px
  width?: number | string;
};

export function CommentMarker({
  iconSrc,
  color,
  width = COMMENT_MARKER_WIDTH,
}: CommentMarkerProps) {
  return (
    <div className="relative aspect-[60/86] shrink-0" style={{ width }}>
      <span
        aria-hidden="true"
        className="absolute top-[calc(70/86*100%)] left-[calc(22/60*100%)] aspect-square w-[calc(16/60*100%)] rounded-full"
        style={{ backgroundColor: color }}
      />
      <img src={iconSrc} alt="" className="absolute top-0 left-0 aspect-square w-full" />
    </div>
  );
}
