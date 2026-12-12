import { expect, test } from "vitest";
import { nextHoveredExclamationId } from "./useExclamationBubbles";

test("既存の「！」にポインタが入ると、その ID をホバー中にする", () => {
  expect(nextHoveredExclamationId(null, "a", true)).toBe("a");
  expect(nextHoveredExclamationId("a", "b", true)).toBe("b");
});

test("ホバー中の「！」からポインタが離れると null に戻す", () => {
  expect(nextHoveredExclamationId("a", "a", false)).toBeNull();
});

test("別の「！」へ移ったあとに前の「！」の離脱が届いても、今のホバー先を維持する", () => {
  expect(nextHoveredExclamationId("b", "a", false)).toBe("b");
  expect(nextHoveredExclamationId(null, "a", false)).toBeNull();
});
