import { expect, test } from "vitest";
import { flameFrameAt, onlyLayers, splitHeldAnimation, tearFrameAt, TEARS } from "./held-sway";
import { EXCLAMATION_KIND_ANIMATIONS } from "./kind-animations";

type Layer = { nm: string; ty: number; hd?: boolean; shapes?: { nm: string }[] };
const layersOf = (data: unknown) => (data as { layers: Layer[] }).layers;
const visible = (data: unknown) => layersOf(data).filter((layer) => !layer.hd && layer.ty !== 3);

test("描かないレイヤーは隠し、親にしている空のレイヤーは残す", () => {
  const data = onlyLayers(EXCLAMATION_KIND_ANIMATIONS.wa, (layer) => layer.nm === "驚き線");
  expect(visible(data).map((layer) => layer.nm)).toEqual(["驚き線"]);
  expect(layersOf(data).some((layer) => layer.ty === 3 && !layer.hd)).toBe(true);
  expect(layersOf(EXCLAMATION_KIND_ANIMATIONS.wa).some((layer) => layer.hd)).toBe(false);
});

test("ワァ！は驚き線を、アツイ！は炎を、揺らす胴から分ける", () => {
  const wa = splitHeldAnimation("wa", EXCLAMATION_KIND_ANIMATIONS.wa);
  expect(visible(wa.body).map((layer) => layer.nm)).not.toContain("驚き線");
  const atsui = splitHeldAnimation("atsui", EXCLAMATION_KIND_ANIMATIONS.atsui);
  expect(visible(atsui.body).map((layer) => layer.nm)).not.toContain("炎");
  expect("flame" in atsui && visible(atsui.flame).map((layer) => layer.nm)).toEqual(["炎"]);
});

test("ナイチャウ！は涙だけを別の JSON にする", () => {
  const parts = splitHeldAnimation("naichau", EXCLAMATION_KIND_ANIMATIONS.naichau);
  const face = (data: unknown) => layersOf(data).find((layer) => layer.nm === "ナイチャウ")!;
  expect(face(parts.body).shapes!.some((shape) => shape.nm.includes("涙"))).toBe(false);
  expect(
    "tears" in parts && face(parts.tears).shapes!.every((shape) => shape.nm.includes("涙")),
  ).toBe(true);
});

test("揺れのない種類は JSON を分けずに写す", () => {
  const parts = splitHeldAnimation("naruhodo", EXCLAMATION_KIND_ANIMATIONS.naruhodo);
  expect(parts).toEqual({ body: EXCLAMATION_KIND_ANIMATIONS.naruhodo });
  expect(parts.body).not.toBe(EXCLAMATION_KIND_ANIMATIONS.naruhodo);
});

test("炎は燃えているコマの間を往復する", () => {
  for (const ms of [0, 100, 220, 500, 1000]) {
    expect(flameFrameAt(ms)).toBeGreaterThanOrEqual(12);
    expect(flameFrameAt(ms)).toBeLessThanOrEqual(18);
  }
});

test("涙は粒ごとにずらして出し、出たあとはくり返し流れる", () => {
  const msPerFrame = 1000 / 30;
  expect(tearFrameAt(0, 0, msPerFrame, 12)).toBe(12);
  expect(tearFrameAt(1, 0, msPerFrame, 12)).toBeNull();
  const later = (5000 * TEARS.speed) / msPerFrame;
  expect(later).toBeGreaterThan(TEARS.cycleFrames * 2);
  for (let index = 0; index < TEARS.count; index++) {
    const frame = tearFrameAt(index, 5000, msPerFrame, 12)!;
    expect(frame >= 25 || frame <= 15).toBe(true);
  }
});
