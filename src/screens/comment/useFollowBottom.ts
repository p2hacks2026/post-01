import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";

// 端数の px で、いちばん下まで届かないことがある
const BOTTOM_TOLERANCE = 2;
// スクロールが止まったとき、いちばん下からこの距離の内にいれば、いちばん下まで動かす
const SNAP_DISTANCE = 40;
// 最後のスクロールのイベントからこの時間たったら、止まったものとみなす
const SCROLL_END_MILLISECONDS = 120;

// いちばん下を見ているときだけ、項目が増えたらいちばん下へ動かす。paused の間は動かさない
export function useFollowBottom(
  scrollerRef: RefObject<HTMLElement | null>,
  itemCount: number,
  paused: boolean,
) {
  const atBottom = useRef(true);
  // 0から始め、出したときにすでにある項目も、増えたものとしていちばん下へ動かす
  const previousCount = useRef(0);
  const scrollEndTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [hasUnseen, setHasUnseen] = useState(false);

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = "auto") => {
      const scroller = scrollerRef.current;
      if (scroller === null) return;
      scroller.scrollTo({ top: scroller.scrollHeight, behavior });
      atBottom.current = true;
      setHasUnseen(false);
    },
    [scrollerRef],
  );

  useLayoutEffect(() => {
    const added = itemCount > previousCount.current;
    previousCount.current = itemCount;
    if (!added) return;
    if (atBottom.current && !paused) {
      scrollToBottom();
    } else {
      setHasUnseen(true);
    }
  }, [itemCount, paused, scrollToBottom]);

  useLayoutEffect(() => () => clearTimeout(scrollEndTimer.current), []);

  function handleScroll() {
    const scroller = scrollerRef.current;
    if (scroller === null) return;
    const distance = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
    atBottom.current = distance <= BOTTOM_TOLERANCE;
    if (atBottom.current) setHasUnseen(false);
    clearTimeout(scrollEndTimer.current);
    scrollEndTimer.current = setTimeout(() => {
      if (distance > BOTTOM_TOLERANCE && distance <= SNAP_DISTANCE) scrollToBottom("smooth");
    }, SCROLL_END_MILLISECONDS);
  }

  return { handleScroll, hasUnseen, scrollToBottom };
}
