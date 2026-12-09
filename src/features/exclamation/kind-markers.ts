import type { ExclamationKindId } from "@shared/exclamation-kinds";
import atsui from "./markers/atsui.svg";
import kininaru from "./markers/kininaru.svg";
import naichau from "./markers/naichau.svg";
import naruhodo from "./markers/naruhodo.svg";
import omoshiroi from "./markers/omoshiroi.svg";
import wa from "./markers/wa.svg";

// 新着欄などに置く縦長の「！」。種類を選ぶボタンには kind-icons の四角い絵を使う。
export const EXCLAMATION_KIND_MARKERS: Record<ExclamationKindId, string> = {
  wa,
  naichau,
  naruhodo,
  omoshiroi,
  kininaru,
  atsui,
};
