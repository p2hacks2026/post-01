import { formatJoinCode, normalizeJoinCode } from "@shared/join-code";
import { joinPath } from "@shared/paths";

export function joinUrl(joinCode: string): string {
  const code = formatJoinCode(normalizeJoinCode(joinCode) ?? joinCode);
  return new URL(joinPath(code), location.origin).href;
}
