import { normalizeJoinCode } from "@shared/join-code";

type JoinRecord = { username: string };

const KEY_PREFIX = "prex:join:";

function keyOf(joinCode: string): string | null {
  const normalized = normalizeJoinCode(joinCode);
  return normalized === null ? null : KEY_PREFIX + normalized;
}

export function readJoinRecord(joinCode: string): JoinRecord | null {
  const key = keyOf(joinCode);
  if (key === null) return null;
  let username: unknown;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    username = (JSON.parse(raw) as { username?: unknown } | null)?.username;
  } catch {
    return null;
  }
  return typeof username === "string" ? { username } : null;
}

export function saveJoinRecord(joinCode: string, record: JoinRecord): void {
  const key = keyOf(joinCode);
  if (key === null) return;
  try {
    localStorage.setItem(key, JSON.stringify(record));
  } catch {
    // 保存できなくても参加は続ける
  }
}
