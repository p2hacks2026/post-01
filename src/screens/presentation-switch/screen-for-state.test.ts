import { expect, test } from "vitest";
import { joinScreenFor, presenterScreenFor } from "./screen-for-state";

test("発表者用 URL は準備中に発表準備画面、発表中に発表者ツール画面、終了で振り返り画面を出す", () => {
  expect(presenterScreenFor("preparing")).toBe("presentation-setup");
  expect(presenterScreenFor("presenting")).toBe("presenter-tool");
  expect(presenterScreenFor("ended")).toBe("review");
});

test("参加リンクは準備中と発表中にスタート画面、終了で閲覧専用のコメント画面を出す", () => {
  expect(joinScreenFor("preparing")).toEqual({ screen: "start", state: "preparing" });
  expect(joinScreenFor("presenting")).toEqual({ screen: "start", state: "presenting" });
  expect(joinScreenFor("ended")).toEqual({ screen: "read-only-comment" });
});
