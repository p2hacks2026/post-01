import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { clampSlideNumber } from "./slide-follow";
import { slideAtScrollEnd } from "./slide-reel-scroll";

// マウスの連続入力では、各段の間にも scrollend が届く。
const WHEEL_IDLE_MS = 100;

export function useSlideReelScroll(
  viewingSlide: number,
  count: number,
  onView: (slide: number) => void,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ top: number; direction: number; reported: number } | null>(null);
  const settleTimer = useRef<number | undefined>(undefined);

  function slideElement(number: number) {
    return containerRef.current?.querySelector<HTMLElement>(`[data-slide-number="${number}"]`);
  }

  function align(number: number, smooth: boolean) {
    clearTimeout(settleTimer.current);
    const container = containerRef.current;
    const slide = slideElement(number)?.getBoundingClientRect();
    if (!container || !slide?.height) return;
    gesture.current = null;
    const top =
      container.scrollTop +
      slide.top -
      container.getBoundingClientRect().top +
      (slide.height - container.clientHeight) / 2;
    container.scrollTo({
      top,
      behavior:
        smooth && !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "smooth"
          : "instant",
    });
  }

  const first = useRef(true);
  useLayoutEffect(() => {
    if (gesture.current?.reported === viewingSlide) return;
    align(viewingSlide, !first.current);
    first.current = false;
  }, [viewingSlide]);

  const realign = useEffectEvent(() => align(viewingSlide, false));
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let width = container.clientWidth;
    let height = container.clientHeight;
    const observer = new ResizeObserver(() => {
      if (container.clientWidth === width && container.clientHeight === height) return;
      width = container.clientWidth;
      height = container.clientHeight;
      realign();
    });
    observer.observe(container);
    document.addEventListener("visibilitychange", realign);
    return () => {
      clearTimeout(settleTimer.current);
      observer.disconnect();
      document.removeEventListener("visibilitychange", realign);
    };
  }, []);

  function startScroll(deltaY: number) {
    clearTimeout(settleTimer.current);
    const container = containerRef.current;
    if (!container) return;
    // ホイールの通知より先にブラウザーが scrollTop を変えることがある。
    // 1 段で止まった場合にも、入力の向きを使って行き先を決める。
    if (!gesture.current) {
      gesture.current = { top: container.scrollTop, direction: 0, reported: viewingSlide };
    }
    if (deltaY !== 0) gesture.current.direction = Math.sign(deltaY);
  }

  function slideStep() {
    const firstSlide = slideElement(1);
    const secondSlide = slideElement(2);
    return firstSlide && secondSlide
      ? secondSlide.getBoundingClientRect().top - firstSlide.getBoundingClientRect().top
      : 0;
  }

  function handleScroll() {
    const user = gesture.current;
    const container = containerRef.current;
    if (!user || !container) return;
    clearTimeout(settleTimer.current);
    const step = slideStep();
    const top = container.scrollTop;
    if (step <= 0) return;
    if (top !== user.top) user.direction = Math.sign(top - user.top);
    user.top = top;
    const closest = clampSlideNumber(Math.round(top / step) + 1, count);
    if (user.reported !== closest) {
      user.reported = closest;
      onView(closest);
    }
  }

  function finishScroll() {
    const user = gesture.current;
    if (!user?.direction) return;
    clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      const step = slideStep();
      if (step <= 0) return;
      const target = slideAtScrollEnd(user.top, step, user.direction, count);
      gesture.current = null;
      if (target === user.reported) align(target, true);
      else onView(target);
    }, WHEEL_IDLE_MS);
  }

  return { containerRef, slideElement, startScroll, handleScroll, finishScroll };
}
