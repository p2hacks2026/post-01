import type { ExclamationKindId } from "@shared/exclamation-kinds";
import atsui from "./characters/atsui.svg";
import kininaru from "./characters/kininaru.svg";
import naichau from "./characters/naichau.svg";
import naruhodo from "./characters/naruhodo.svg";
import omoshiroi from "./characters/omoshiroi.svg";
import wa from "./characters/wa.svg";

// 新着欄などに置く「！キャラクター」の顔。Figma の「デザインこねこね」の振り返り画面にある
// 48px の6種類（node 547:724）を書き出し、祖先の背景を除いた。発表者ツール画面_v2 の 36px の顔と同じ比率である。
// 種類を選ぶボタンには kind-icons の絵を使う。
export const EXCLAMATION_KIND_CHARACTERS: Record<ExclamationKindId, string> = {
  wa,
  naichau,
  naruhodo,
  omoshiroi,
  kininaru,
  atsui,
};
