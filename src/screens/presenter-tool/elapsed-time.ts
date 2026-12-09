import { useEffect, useState } from "react";

const SECOND_MS = 1000;

// 「0:00」の形にする。60 分を超えても時間の桁は足さず、分で数える。
// 負の値は 0:00 にする。端末の時計がサーバーより遅れているときと、計測を始めた直後の描画で負になる
export function formatElapsedTime(elapsedMs: number): string {
  const totalSeconds = Math.floor(Math.max(elapsedMs, 0) / SECOND_MS);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function msUntilNextSecond(elapsedMs: number): number {
  return SECOND_MS - (((elapsedMs % SECOND_MS) + SECOND_MS) % SECOND_MS);
}

// 計測していない（startedAt が null の）ときは null を返す
export function useElapsedTime(startedAt: number | null): string | null {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (startedAt === null) return;
    const start = startedAt;
    let timeoutId: ReturnType<typeof setTimeout>;
    function tick() {
      const current = Date.now();
      setNow(current);
      // 秒が変わる瞬間に合わせて数える。一定の間隔で数えると、複数の画面で表示が最大 1 秒ずれる
      timeoutId = setTimeout(tick, msUntilNextSecond(current - start));
    }
    tick();
    return () => clearTimeout(timeoutId);
  }, [startedAt]);

  return startedAt === null ? null : formatElapsedTime(now - startedAt);
}
