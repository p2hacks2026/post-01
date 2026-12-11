import { formatJoinCode, normalizeJoinCode } from "@shared/join-code";

// 入口の画面で入れた参加コードを、配っている参加リンクと同じ形にする。形が違う入力は null を返す
export function joinCodeFromInput(input: string): string | null {
  const joinCode = normalizeJoinCode(input);
  return joinCode === null ? null : formatJoinCode(joinCode);
}
