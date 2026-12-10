import { displayJoinCode } from "@shared/join-code";
import { joinPath } from "@shared/paths";

export function joinUrl(joinCode: string): string {
  return new URL(joinPath(displayJoinCode(joinCode)), location.origin).href;
}
