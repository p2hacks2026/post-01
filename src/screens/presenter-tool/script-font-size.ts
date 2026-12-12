export const DEFAULT_SCRIPT_FONT_SIZE = 22;
export const MIN_SCRIPT_FONT_SIZE = 16;
export const MAX_SCRIPT_FONT_SIZE = 32;
export const SCRIPT_FONT_SIZE_STEP = 2;

export function stepScriptFontSize(current: number, direction: "decrease" | "increase"): number {
  const next =
    direction === "decrease" ? current - SCRIPT_FONT_SIZE_STEP : current + SCRIPT_FONT_SIZE_STEP;
  return Math.min(MAX_SCRIPT_FONT_SIZE, Math.max(MIN_SCRIPT_FONT_SIZE, next));
}
