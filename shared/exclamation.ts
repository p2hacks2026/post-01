import * as z from "zod";
import { EXCLAMATION_KIND_IDS, type ExclamationKindId } from "./exclamation-kinds";
import { EXCLAMATION_TEXT_MAX_LENGTH, USERNAME_MAX_LENGTH } from "./limits";

export type Exclamation = {
  id: string;
  slideNumber: number;
  position: { x: number; y: number };
  kind: ExclamationKindId;
  text: string | null;
  username: string | null;
  sentAt: number;
};

// 「！」の文章から取り出した言葉。同じ反応の言葉は、発表の中で同じ ID になる
export type Word = {
  id: string;
  text: string;
};

// 1つの「！」の文章から取り出した言葉。同じ言葉は1つだけ入る
export type ExclamationWords = {
  exclamationId: string;
  words: Word[];
};

export type ExclamationList = {
  exclamations: Exclamation[];
  // 言葉を取り出し終えた「！」だけが入る。文章のない「！」は入らない
  exclamationWords: ExclamationWords[];
  timeOrigin: number | null;
};

const ratio = z.number().min(0).max(1);

export const newExclamationSchema = z.object({
  slideNumber: z.int().min(1),
  position: z.object({ x: ratio, y: ratio }),
  kind: z.enum(EXCLAMATION_KIND_IDS),
  text: z
    .string()
    .max(EXCLAMATION_TEXT_MAX_LENGTH)
    .regex(/^[^\r\n]*$/)
    .optional(),
  username: z.string().max(USERNAME_MAX_LENGTH).optional(),
});

export type NewExclamation = z.infer<typeof newExclamationSchema>;

// 空白だけの文章とユーザーネームは、ないものとして扱う
export function blankToNull(value: string | undefined): string | null {
  return value === undefined || value.trim() === "" ? null : value;
}
