import type { Exclamation, ExclamationWords } from "@shared/exclamation";
import { expect, test } from "vitest";
import {
  addLoadedDeadlines,
  addReceivedDeadlines,
  WORD_EXTRACTION_TIMEOUT_MS,
  wordExtractionDeadline,
} from "./word-extraction";

const BASE = Date.UTC(2026, 11, 12, 10, 0, 0);

function exclamation(id: string, text: string | null = "すごい", sentAt = BASE): Exclamation {
  return {
    id,
    slideNumber: 1,
    position: { x: 0.5, y: 0.5 },
    kind: "wa",
    text,
    username: null,
    sentAt,
  };
}

function wordsFor(exclamationId: string): ExclamationWords {
  return { exclamationId, words: [{ id: `w-${exclamationId}`, text: "すごい" }] };
}

test("文章のある「！」が届いて言葉がまだのときは、期限まで待ち対象になる", () => {
  const item = exclamation("a", "すごい", BASE);
  const deadlines = addReceivedDeadlines(new Map(), [item], BASE);

  expect(wordExtractionDeadline([item], [], deadlines, BASE)).toBe(
    BASE + WORD_EXTRACTION_TIMEOUT_MS,
  );
  expect(wordExtractionDeadline([item], [], deadlines, BASE + WORD_EXTRACTION_TIMEOUT_MS - 1)).toBe(
    BASE + WORD_EXTRACTION_TIMEOUT_MS,
  );
});

test("言葉が届くと、期限前でも待ち対象から外れる", () => {
  const item = exclamation("a", "すごい", BASE);
  const deadlines = addReceivedDeadlines(new Map(), [item], BASE);

  expect(wordExtractionDeadline([item], [wordsFor("a")], deadlines, BASE + 1_000)).toBeNull();
});

test("言葉が届かないまま期限に達すると、待ち対象から外れる", () => {
  const item = exclamation("a", "すごい", BASE);
  const deadlines = addReceivedDeadlines(new Map(), [item], BASE);

  expect(
    wordExtractionDeadline([item], [], deadlines, BASE + WORD_EXTRACTION_TIMEOUT_MS),
  ).toBeNull();
});

test("文章のない「！」と空白だけの「！」は待ち対象にしない", () => {
  const items = [
    exclamation("a", null, BASE),
    exclamation("b", "", BASE),
    exclamation("c", " \u3000", BASE),
  ];
  const received = addReceivedDeadlines(new Map(), items, BASE);
  const loaded = addLoadedDeadlines(new Map(), items, BASE);

  expect(received.size).toBe(0);
  expect(loaded.size).toBe(0);
  expect(wordExtractionDeadline(items, [], received, BASE)).toBeNull();
});

test("複数の「！」を待っているときは、最後に期限が来る時刻を返し、片方が届いても残りを待つ", () => {
  const first = exclamation("a", "すごい", BASE);
  const second = exclamation("b", "なるほど", BASE + 5_000);
  let deadlines = addReceivedDeadlines(new Map(), [first], BASE);
  deadlines = addReceivedDeadlines(deadlines, [second], BASE + 5_000);

  expect(wordExtractionDeadline([first, second], [], deadlines, BASE + 5_000)).toBe(
    BASE + 5_000 + WORD_EXTRACTION_TIMEOUT_MS,
  );
  expect(wordExtractionDeadline([first, second], [wordsFor("b")], deadlines, BASE + 6_000)).toBe(
    BASE + WORD_EXTRACTION_TIMEOUT_MS,
  );
  expect(
    wordExtractionDeadline(
      [first, second],
      [wordsFor("b")],
      deadlines,
      BASE + WORD_EXTRACTION_TIMEOUT_MS,
    ),
  ).toBeNull();
});

test("前の「！」が期限切れになったあとに新しい「！」が届くと、新しい分だけを待つ", () => {
  const failed = exclamation("a", "失敗した", BASE);
  const next = exclamation("b", "新しい", BASE + WORD_EXTRACTION_TIMEOUT_MS + 1_000);
  let deadlines = addReceivedDeadlines(new Map(), [failed], BASE);
  deadlines = addReceivedDeadlines(deadlines, [next], BASE + WORD_EXTRACTION_TIMEOUT_MS + 1_000);

  expect(
    wordExtractionDeadline(
      [failed, next],
      [],
      deadlines,
      BASE + WORD_EXTRACTION_TIMEOUT_MS + 1_000,
    ),
  ).toBe(BASE + WORD_EXTRACTION_TIMEOUT_MS + 1_000 + WORD_EXTRACTION_TIMEOUT_MS);
  expect(
    wordExtractionDeadline(
      [failed, next],
      [wordsFor("b")],
      deadlines,
      BASE + WORD_EXTRACTION_TIMEOUT_MS + 3_000,
    ),
  ).toBeNull();
});

test("WebSocket で届いた「！」は、端末の時計がサーバーより進んでいても上限まで待つ", () => {
  const serverSentAt = BASE - 60_000;
  const item = exclamation("a", "すごい", serverSentAt);
  const deadlines = addReceivedDeadlines(new Map(), [item], BASE);

  expect(wordExtractionDeadline([item], [], deadlines, BASE)).toBe(
    BASE + WORD_EXTRACTION_TIMEOUT_MS,
  );
});

test("一覧で取った古い「！」は、言葉が付いていなくても待ち対象にしない", () => {
  const expired = exclamation("a", "失敗した", BASE - WORD_EXTRACTION_TIMEOUT_MS);
  const stillPending = exclamation("b", "直前", BASE - WORD_EXTRACTION_TIMEOUT_MS + 1);
  const deadlines = addLoadedDeadlines(new Map(), [expired, stillPending], BASE);

  expect(deadlines.has("a")).toBe(false);
  expect(wordExtractionDeadline([expired, stillPending], [], deadlines, BASE)).toBe(BASE + 1);
  expect(wordExtractionDeadline([expired, stillPending], [], deadlines, BASE + 1)).toBeNull();
});

test("一覧で取った「！」の送信時刻が端末の時計より未来でも、待ち時間は上限を超えない", () => {
  const item = exclamation("a", "すごい", BASE + 60_000);
  const deadlines = addLoadedDeadlines(new Map(), [item], BASE);

  expect(wordExtractionDeadline([item], [], deadlines, BASE)).toBe(
    BASE + WORD_EXTRACTION_TIMEOUT_MS,
  );
});

test("WebSocket で先に受け取った「！」の期限は、あとから届いた一覧で上書きしない", () => {
  const item = exclamation("a", "すごい", BASE - 60_000);
  const received = addReceivedDeadlines(new Map(), [item], BASE);
  const afterLoad = addLoadedDeadlines(received, [item], BASE + 1_000);

  expect(afterLoad).toBe(received);
  expect(wordExtractionDeadline([item], [], afterLoad, BASE + 1_000)).toBe(
    BASE + WORD_EXTRACTION_TIMEOUT_MS,
  );
});

test("一覧より先に言葉が届いていた「！」は、一覧を読み込んでも待ち対象にならない", () => {
  const item = exclamation("a", "すごい", BASE - 2_000);
  const deadlines = addLoadedDeadlines(new Map(), [item], BASE);

  expect(wordExtractionDeadline([item], [wordsFor("a")], deadlines, BASE)).toBeNull();
});
