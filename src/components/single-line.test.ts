import { expect, test } from "vitest";
import { replaceLineBreaks } from "./single-line";

test("改行は種類によらず空白1つになる", () => {
  expect(replaceLineBreaks("1行目\n2行目\r\n3行目\r4行目")).toBe("1行目 2行目 3行目 4行目");
});
