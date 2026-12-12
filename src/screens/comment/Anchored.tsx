import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { COMMENT_MARKER_DOT_CENTER_Y, COMMENT_MARKER_WIDTH } from "../../components/CommentMarker";

type Side = "right" | "left";

type AnchoredProps = {
  position: { x: number; y: number };
  className?: string;
  children: (side: Side) => ReactNode;
};

// 子が出す「アイコンと入力の枠（または吹き出し）」のうち、アイコンの点を position の位置に合わせて置く。
// 右に出すとスライドの部分（CommentSlideStage の main）からはみ出すときは、左に出す
export function Anchored({ position, className, children }: AnchoredProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<Side>("right");

  useLayoutEffect(() => {
    const anchor = anchorRef.current!;
    const group = groupRef.current!;
    const update = () => {
      const dotX = anchor.getBoundingClientRect().left;
      const rightEdge = dotX - COMMENT_MARKER_WIDTH / 2 + group.offsetWidth;
      const bound = anchor.closest("main")?.getBoundingClientRect().right ?? window.innerWidth;
      setSide(rightEdge > bound ? "left" : "right");
    };
    update();
    // 子の幅は右でも左でも変わらないので、向きを変えても測り直しは続かない
    const observer = new ResizeObserver(update);
    observer.observe(group);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [position.x]);

  return (
    <div
      ref={anchorRef}
      className="absolute size-0"
      style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
    >
      <div
        ref={groupRef}
        className={`absolute w-max ${className ?? ""}`}
        style={{
          top: -COMMENT_MARKER_DOT_CENTER_Y,
          ...(side === "right"
            ? { left: -COMMENT_MARKER_WIDTH / 2 }
            : { right: -COMMENT_MARKER_WIDTH / 2 }),
        }}
      >
        {children(side)}
      </div>
    </div>
  );
}
