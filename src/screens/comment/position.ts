const clamp = (value: number) => Math.min(1, Math.max(0, value));

// スライドの左上を (0, 0)、右下を (1, 1) とする割合にする
export function toSlideRatio(
  point: { x: number; y: number },
  slide: { left: number; top: number; width: number; height: number },
) {
  return {
    x: clamp((point.x - slide.left) / slide.width),
    y: clamp((point.y - slide.top) / slide.height),
  };
}

export function isInSlide(
  point: { x: number; y: number },
  slide: { left: number; top: number; right: number; bottom: number },
) {
  return (
    point.x >= slide.left &&
    point.x <= slide.right &&
    point.y >= slide.top &&
    point.y <= slide.bottom
  );
}
