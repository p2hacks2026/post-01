import type { ExclamationKindId } from "@shared/exclamation-kinds";
import atsui from "./icons/atsui.svg?inline";
import kininaru from "./icons/kininaru.svg?inline";
import naichau from "./icons/naichau.svg?inline";
import naruhodo from "./icons/naruhodo.svg?inline";
import omoshiroi from "./icons/omoshiroi.svg?inline";
import wa from "./icons/wa.svg?inline";

// 値は SVG の大きさによらず data URL で、ファイルの外を読めない HTML 出力に入れる
export const EXCLAMATION_KIND_ICON_DATA_URLS: Record<ExclamationKindId, string> = {
  wa,
  naichau,
  naruhodo,
  omoshiroi,
  kininaru,
  atsui,
};
