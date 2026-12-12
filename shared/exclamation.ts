import * as z from "zod";
import { EXCLAMATION_KIND_IDS, type ExclamationKindId } from "./exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH, USERNAME_MAX_LENGTH } from "./limits";

export type ExclamationPosition = { x: number; y: number };

export type Exclamation = {
  id: string;
  // 位置のない「！」は、サーバーが受け付けたときに発表者が出していたスライド
  slideNumber: number;
  position: ExclamationPosition | null;
  kind: ExclamationKindId;
  text: string | null;
  username: string | null;
  sentAt: number;
};

// 位置のない「！」はスライドの上に置かない画面で、絞り込みに使う
export function hasPosition<T extends { position: ExclamationPosition | null }>(
  exclamation: T,
): exclamation is T & { position: ExclamationPosition } {
  return exclamation.position !== null;
}

// 同じ反応の言葉は、発表の中で同じ ID になる
export type Word = {
  id: string;
  text: string;
};

export type ExclamationWords = {
  exclamationId: string;
  words: Word[];
};

export type ExclamationList = {
  exclamations: Exclamation[];
  // 言葉を取り出し終えた「！」だけが入る
  exclamationWords: ExclamationWords[];
  timeOrigin: number | null;
};

const ratio = z.number().min(0).max(1);

// スライド番号と位置は組で送る。組を省けるのは文章があるときだけ
export const newExclamationSchema = z
  .object({
    slideNumber: z.int().min(1).optional(),
    position: z.object({ x: ratio, y: ratio }).optional(),
    kind: z.enum(EXCLAMATION_KIND_IDS),
    text: z
      .string()
      .max(EXCLAMATION_TEXT_MAX_LENGTH)
      .regex(/^[^\r\n]*$/)
      .optional(),
    username: z.string().max(USERNAME_MAX_LENGTH).optional(),
  })
  .refine((value) => (value.slideNumber === undefined) === (value.position === undefined))
  .refine((value) => value.position !== undefined || blankToNull(value.text) !== null);

export type NewExclamation = z.infer<typeof newExclamationSchema>;

// 空白だけの文章とユーザーネームは、ないものとして扱う
export function blankToNull(value: string | undefined): string | null {
  return value === undefined || value.trim() === "" ? null : value;
}
