import { expect, test } from "vitest";
import { dotPosition } from "./exclamation-placement";

test("端の近くに置かれた「！」でも、点は置かれた位置から動かない", () => {
  for (const position of [
    { x: 0, y: 0 },
    { x: 1, y: 0.5 },
    { x: 1, y: 1 },
  ]) {
    expect(dotPosition(position)).toEqual({
      left: `${position.x * 100}%`,
      top: `${position.y * 100}%`,
    });
  }
});
