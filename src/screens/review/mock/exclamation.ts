// PR #109 の shared/exclamation.ts の型だけの写し。PR #109 がマージされたら、このファイルを消し、import 先を @shared/exclamation に替える
import type { ExclamationKindId } from "./exclamation-kinds";

export type Exclamation = {
  id: string;
  slideNumber: number;
  position: { x: number; y: number };
  kind: ExclamationKindId;
  text: string | null;
  username: string | null;
  sentAt: number;
};
