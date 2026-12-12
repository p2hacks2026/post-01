const KEY = "prex:comment-onboarding-seen";

export function hasSeenCommentOnboarding(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

export function markCommentOnboardingSeen(): void {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // 保存できなくても、コメント画面は使える
  }
}
