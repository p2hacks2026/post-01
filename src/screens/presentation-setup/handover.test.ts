import { afterEach, expect, test } from "vitest";
import { clearHandover, handOver, handoverFor } from "./handover";

const handover = {
  presenterToken: "token",
  presentation: {
    state: "preparing" as const,
    currentSlide: null,
    startedAt: null,
    endedAt: null,
    hasExclamations: false,
    joinCode: "ABC123",
    presentationName: "a",
    presenterName: "",
    slides: [],
  },
  selectedIndex: 4,
  sidebarScrollTop: 320,
};

afterEach(clearHandover);

test("引き継いだ発表の画面には、選んでいた番号とスクロール位置を渡す", () => {
  handOver(handover);

  expect(handoverFor("token")).toEqual(handover);
});

test("別の発表の画面には渡さない", () => {
  handOver(handover);

  expect(handoverFor("other")).toBeNull();
});

test("消したあとは渡さない", () => {
  handOver(handover);

  clearHandover();

  expect(handoverFor("token")).toBeNull();
});
