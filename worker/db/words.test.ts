import { env } from "cloudflare:workers";
import { expect, test } from "vitest";
import { createTestPresentation } from "../test-helpers";
import { createDb } from "./index";
import { exclamationWords, words } from "./schema";
import { listExclamationWords, listFrequentWords, saveExclamationWords } from "./words";

const db = createDb(env.DB);

test("新しい言葉を足して「！」に付ける", async () => {
  const { id } = await createTestPresentation(db);

  const first = await saveExclamationWords(db, id, "e1", [
    { text: "UIきれい" },
    { text: "重そう" },
  ]);

  expect(first).toEqual({
    exclamationId: "e1",
    words: [
      { id: expect.any(String), text: "UIきれい" },
      { id: expect.any(String), text: "重そう" },
    ],
  });
  expect(await listExclamationWords(db, id)).toEqual([first]);
});

test("既出の言葉の ID と、同じ表記の新しい言葉は、どちらも既出の言葉に付ける", async () => {
  const { id } = await createTestPresentation(db);
  const { words } = await saveExclamationWords(db, id, "e1", [{ text: "おじかわいい" }]);
  const oji = words[0];

  const byId = await saveExclamationWords(db, id, "e2", [{ id: oji?.id ?? "" }]);
  const byText = await saveExclamationWords(db, id, "e3", [{ text: "おじかわいい" }]);

  expect(byId.words).toEqual([oji]);
  expect(byText.words).toEqual([oji]);
  expect(await listFrequentWords(db, id, 100)).toEqual([oji]);
});

test("1つの「！」に同じ言葉を2回選んだときは1つだけ付ける", async () => {
  const { id } = await createTestPresentation(db);

  const saved = await saveExclamationWords(db, id, "e1", [{ text: "いいね" }, { text: "いいね" }]);

  expect(saved.words).toHaveLength(1);
  expect(await listExclamationWords(db, id)).toEqual([saved]);
});

test("ほかの発表の言葉の ID は付けない", async () => {
  const { id } = await createTestPresentation(db);
  const other = await createTestPresentation(db);
  const { words } = await saveExclamationWords(db, other.id, "o1", [{ text: "すごい" }]);

  const saved = await saveExclamationWords(db, id, "e1", [
    { id: words[0]?.id ?? "" },
    { text: "草" },
  ]);

  expect(saved.words.map((word) => word.text)).toEqual(["草"]);
});

test("言葉の一覧と「！」ごとの言葉を、発表で絞って返す", async () => {
  const { id } = await createTestPresentation(db);
  const other = await createTestPresentation(db);
  const a = await saveExclamationWords(db, id, "a", [{ text: "すごい" }, { text: "草" }]);
  const b = await saveExclamationWords(db, id, "b", [{ text: "草" }]);
  await saveExclamationWords(db, other.id, "c", [{ text: "すごい" }]);

  expect(await listExclamationWords(db, id)).toEqual([a, b]);
  expect((await listFrequentWords(db, id, 100)).map((word) => word.text)).toEqual(["すごい", "草"]);
});

test("言葉の一覧は、言葉を含むコメントの件数が多い順に、同数なら新しく足した順に上限の数まで選び、足した順に並べて返す", async () => {
  const { id } = await createTestPresentation(db);
  await saveExclamationWords(db, id, "a", [{ text: "古い1件" }]);
  await saveExclamationWords(db, id, "b", [{ text: "2件" }]);
  await saveExclamationWords(db, id, "c", [{ text: "2件" }, { text: "新しい1件" }]);
  await saveExclamationWords(db, id, "d", [{ text: "いちばん新しい1件" }]);
  await db
    .insert(words)
    .values({ id: `${id}-zero`, presentationId: id, text: "0件", createdAt: new Date() });

  const texts = async (limit: number) =>
    (await listFrequentWords(db, id, limit)).map((word) => word.text);
  expect(await texts(1)).toEqual(["2件"]);
  expect(await texts(2)).toEqual(["2件", "いちばん新しい1件"]);
  expect(await texts(3)).toEqual(["2件", "新しい1件", "いちばん新しい1件"]);
  expect(await texts(4)).toEqual(["古い1件", "2件", "新しい1件", "いちばん新しい1件"]);
  expect(await texts(5)).toEqual(["古い1件", "2件", "新しい1件", "いちばん新しい1件", "0件"]);
  expect(await texts(6)).toEqual(await texts(5));
});

test("言葉の一覧の件数に、ほかの発表の「！」の行を入れない", async () => {
  const { id } = await createTestPresentation(db);
  const other = await createTestPresentation(db);
  const old = await saveExclamationWords(db, id, "a", [{ text: "古い1件" }]);
  await saveExclamationWords(db, id, "b", [{ text: "新しい1件" }]);
  await db.insert(exclamationWords).values(
    ["o1", "o2"].map((exclamationId) => ({
      exclamationId,
      wordId: old.words[0]?.id ?? "",
      presentationId: other.id,
    })),
  );

  expect((await listFrequentWords(db, id, 1)).map((word) => word.text)).toEqual(["新しい1件"]);
});

test("「！」ごとの言葉は、言葉を足した順ではなく、保存したときに選んだ順に返す", async () => {
  const { id } = await createTestPresentation(db);
  await saveExclamationWords(db, id, "a", [{ text: "すごい" }]);
  const b = await saveExclamationWords(db, id, "b", [{ text: "草" }, { text: "すごい" }]);

  expect(b.words.map((word) => word.text)).toEqual(["草", "すごい"]);
  expect((await listExclamationWords(db, id))[1]).toEqual(b);
});

test("同じ新しい言葉を何度選んでも、1行だけ足す", async () => {
  const { id } = await createTestPresentation(db);

  const saved = await saveExclamationWords(
    db,
    id,
    "e1",
    Array.from({ length: 30 }, () => ({ text: "いいね" })),
  );

  expect(saved.words.map((word) => word.text)).toEqual(["いいね"]);
});
