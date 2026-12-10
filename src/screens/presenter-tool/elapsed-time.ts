// 60分を超えても、分の桁をそのまま増やす
export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

// 端末の時計がサーバーより遅れていて now が始めた時刻より前のときは、00:00 にする
export function elapsedTime(timerStartedAt: number | null, now: number): string | null {
  if (timerStartedAt === null) return null;
  return formatDuration(Math.max(0, now - timerStartedAt));
}
