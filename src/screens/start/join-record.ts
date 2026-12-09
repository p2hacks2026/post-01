import { normalizeJoinCode } from "@shared/join-code";

export type JoinRecord = { username: string };

const KEY_PREFIX = "prex:join:";

function keyOf(joinCode: string): string | null {
  const normalized = normalizeJoinCode(joinCode);
  return normalized === null ? null : KEY_PREFIX + normalized;
}

// 参加していないときと、記録が読めないとき（壊れている、localStorage が使えない）は null を返す
export function readJoinRecord(joinCode: string): JoinRecord | null {
  const key = keyOf(joinCode);
  if (key === null) return null;
  let username: unknown;
  try {
    // ブラウザの設定で保存が禁止されていると、localStorage を読むだけで例外が出る
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    username = (JSON.parse(raw) as { username?: unknown } | null)?.username;
  } catch {
    return null;
  }
  return typeof username === "string" ? { username } : null;
}

// 保存できなかったときも例外は投げない。呼ぶ側は、保存できたかにかかわらず参加したものとして画面を進める
export function saveJoinRecord(joinCode: string, record: JoinRecord): void {
  const key = keyOf(joinCode);
  if (key === null) return;
  try {
    localStorage.setItem(key, JSON.stringify(record));
  } catch {
    // 保存が禁止されているときと容量を超えたときは、再読み込みすると入力のカードに戻るだけにする
  }
}
