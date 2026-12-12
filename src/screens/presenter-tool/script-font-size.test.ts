import { expect, test } from "vitest";
import {
  DEFAULT_SCRIPT_FONT_SIZE,
  MAX_SCRIPT_FONT_SIZE,
  MIN_SCRIPT_FONT_SIZE,
  SCRIPT_FONT_SIZE_STEP,
  stepScriptFontSize,
} from "./script-font-size";

test("文字サイズを 2px 刻みで増減する", () => {
  expect(stepScriptFontSize(DEFAULT_SCRIPT_FONT_SIZE, "decrease")).toBe(
    DEFAULT_SCRIPT_FONT_SIZE - SCRIPT_FONT_SIZE_STEP,
  );
  expect(stepScriptFontSize(DEFAULT_SCRIPT_FONT_SIZE, "increase")).toBe(
    DEFAULT_SCRIPT_FONT_SIZE + SCRIPT_FONT_SIZE_STEP,
  );
});

test("下限より小さくならず、上限より大きくならない", () => {
  expect(stepScriptFontSize(MIN_SCRIPT_FONT_SIZE, "decrease")).toBe(MIN_SCRIPT_FONT_SIZE);
  expect(stepScriptFontSize(MIN_SCRIPT_FONT_SIZE + 1, "decrease")).toBe(MIN_SCRIPT_FONT_SIZE);
  expect(stepScriptFontSize(MAX_SCRIPT_FONT_SIZE, "increase")).toBe(MAX_SCRIPT_FONT_SIZE);
  expect(stepScriptFontSize(MAX_SCRIPT_FONT_SIZE - 1, "increase")).toBe(MAX_SCRIPT_FONT_SIZE);
});
