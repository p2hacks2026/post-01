// 「前の発表を復元」で移る先。最後に作った発表の発表者用トークンを1つだけ持つ
const KEY = "prex:last-presenter-token";

export function readLastPresenterToken(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveLastPresenterToken(presenterToken: string): void {
  try {
    localStorage.setItem(KEY, presenterToken);
  } catch {
    // 保存できなくても、作った発表へは移る
  }
}
