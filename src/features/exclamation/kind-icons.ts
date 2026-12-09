import type { ExclamationKindId } from "@shared/exclamation-kinds";
import atsui from "./icons/atsui.svg";
import kininaru from "./icons/kininaru.svg";
import naichau from "./icons/naichau.svg";
import naruhodo from "./icons/naruhodo.svg";
import omoshiroi from "./icons/omoshiroi.svg";
import wa from "./icons/wa.svg";

// 値は画像の URL で、<img> の src に渡す
export const EXCLAMATION_KIND_ICONS: Record<ExclamationKindId, string> = {
  wa,
  naichau,
  naruhodo,
  omoshiroi,
  kininaru,
  atsui,
};
