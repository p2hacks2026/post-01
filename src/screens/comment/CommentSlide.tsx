import type { ReactNode } from "react";
import { type SlidePosition, toSlidePosition } from "./slide-position";

type Props = {
  imageUrl: string;
  onPress: (position: SlidePosition) => void;
  // スライドと同じ大きさの層に置く。位置は left / top を割合の % で指定すると、スライドの大きさが変わってもずれない
  children?: ReactNode;
};

export function CommentSlide({ imageUrl, onPress, children }: Props) {
  return (
    <div className="relative aspect-video w-full">
      <img src={imageUrl} alt="スライド" className="size-full object-contain" />
      {/* 押した位置を渡す層で、キーボードでは位置を指せないので、キーのハンドラーと role を付けない */}
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        className="absolute inset-0"
        onClick={(event) => {
          // 層の上に置いた部品を押したときは、スライドを押したことにしない
          if (event.target !== event.currentTarget) return;
          onPress(
            toSlidePosition(
              event.clientX,
              event.clientY,
              event.currentTarget.getBoundingClientRect(),
            ),
          );
        }}
      >
        {children}
      </div>
    </div>
  );
}
