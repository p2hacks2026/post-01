import type { ExclamationKindId } from "@shared/exclamation-kinds";
import barAtsui from "./animations/bar/atsui.json";
import barKininaru from "./animations/bar/kininaru.json";
import barNaichau from "./animations/bar/naichau.json";
import barNaruhodo from "./animations/bar/naruhodo.json";
import barOmoshiroi from "./animations/bar/omoshiroi.json";
import barWa from "./animations/bar/wa.json";
import type { LottieAnimationData } from "./kind-animations";

// 種類のバーで、選んだときに再生する。キャラクターは四角のまま残る
export const EXCLAMATION_KIND_BAR_ANIMATIONS: Record<ExclamationKindId, LottieAnimationData> = {
  wa: barWa,
  naichau: barNaichau,
  naruhodo: barNaruhodo,
  omoshiroi: barOmoshiroi,
  kininaru: barKininaru,
  atsui: barAtsui,
};

// 種類のバー用の JSON の、四角の左上（JSON の画面の座標）。幅は kind-animations.ts の ANIMATION_SQUARE_WIDTH と同じ
export const BAR_ANIMATION_SQUARE_ORIGIN = { x: 134.5, y: 222.5 };
