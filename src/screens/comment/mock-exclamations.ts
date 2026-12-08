import { blankToNull, type Exclamation } from "@shared/exclamation";
import { EXCLAMATION_KINDS } from "@shared/exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH } from "@shared/limits";
import type { ExclamationInput } from "./CommentScreen";

// 「！」の一覧を返す API と WebSocket（#93）につなぐまでの、stories 用の「！」
function mockExclamation(
  id: string,
  position: Exclamation["position"],
  kindIndex: number,
  text: string | null,
): Exclamation {
  const kind = EXCLAMATION_KINDS[kindIndex % EXCLAMATION_KINDS.length]!.id;
  return { id, slideNumber: 1, position, kind, text, username: null, sentAt: 0 };
}

export const MOCK_FEW_EXCLAMATIONS: Exclamation[] = [
  mockExclamation("few-1", { x: 0.25, y: 0.45 }, 0, "この視点はなかった！"),
  mockExclamation("few-2", { x: 0.55, y: 0.6 }, 1, null),
  mockExclamation("few-3", { x: 0.4, y: 0.8 }, 2, "あ".repeat(EXCLAMATION_TEXT_MAX_LENGTH)),
  mockExclamation("few-right", { x: 0.97, y: 0.5 }, 0, "右端の近くに置いた「！」"),
  mockExclamation("few-top", { x: 0.7, y: 0.02 }, 1, "上端の近くに置いた「！」"),
];

export const MOCK_PILED_EXCLAMATIONS: Exclamation[] = Array.from({ length: 40 }, (_, index) =>
  mockExclamation(
    `piled-${index}`,
    { x: 0.5 + ((index % 7) - 3) * 0.004, y: 0.5 + ((index % 5) - 2) * 0.006 },
    index,
    `重なった「！」${index + 1}`,
  ),
);

// 「！」を送る API（#93）につなぐまでの、成功する送信
export async function mockSend(input: ExclamationInput): Promise<Exclamation> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return {
    ...input,
    id: crypto.randomUUID(),
    slideNumber: 1,
    text: blankToNull(input.text),
    username: null,
    sentAt: 0,
  };
}
