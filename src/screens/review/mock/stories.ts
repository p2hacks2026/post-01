// 振り返り画面の stories で使う、スライドと「！」の偽のデータ
import type { Exclamation } from "./exclamation";
import { EXCLAMATION_KINDS } from "./exclamation-kinds";
import type { Slide } from "./presentation";

export const MOCK_TIME_ORIGIN = Date.UTC(2026, 11, 20, 13, 0, 0);

function slideImageUrl(slideNumber: number, width: number, height: number) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#e5e5e5"/><text x="${width / 2}" y="${height * 0.62}" font-size="${height * 0.36}" text-anchor="middle" fill="#7f7f7f">${slideNumber}</text></svg>`,
  )}`;
}

export function mockSlides(count: number): Slide[] {
  return Array.from({ length: count }, (_, index) => ({
    thumbnailUrl: slideImageUrl(index + 1, 160, 90),
    imageUrl: slideImageUrl(index + 1, 1280, 720),
  }));
}

const TEXTS = [
  "ここ分かりやすい",
  null,
  "この図をもう少し大きく見たいです",
  "なるほど！",
  null,
  "このグラフの縦軸の単位は何ですか？",
];
const USERNAMES = ["ういろ", null, "たなか", "Suzuki", null];

// 送信時刻は、起点から 23 秒ずつ空けて送られた順に並べる
export function mockExclamations(
  slideNumber: number,
  count: number,
  startSeconds = 0,
): Exclamation[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${slideNumber}-${index}`,
    slideNumber,
    position: { x: ((index * 37) % 90) / 100 + 0.05, y: ((index * 53) % 80) / 100 + 0.1 },
    kind: EXCLAMATION_KINDS[index % EXCLAMATION_KINDS.length]!.id,
    text: TEXTS[index % TEXTS.length] ?? null,
    username: USERNAMES[index % USERNAMES.length] ?? null,
    sentAt: MOCK_TIME_ORIGIN + (startSeconds + index * 23) * 1000,
  }));
}

// 時間の境目、文章とユーザーネームの有無、文章の長さ、送信時刻が同じ「！」を1枚に集める
export function mockEdgeCaseExclamations(slideNumber: number): Exclamation[] {
  const base = { slideNumber, position: { x: 0.5, y: 0.5 }, kind: "wa" } as const;
  return [
    {
      ...base,
      id: "over-an-hour",
      text: "60分を超えた時間",
      username: "ういろ",
      sentAt: MOCK_TIME_ORIGIN + (75 * 60 + 3) * 1000,
    },
    {
      ...base,
      id: "sixty",
      kind: "atsui",
      text: "60秒",
      username: null,
      sentAt: MOCK_TIME_ORIGIN + 60_000,
    },
    {
      ...base,
      id: "fifty-nine",
      kind: "naichau",
      text: "59秒",
      username: "たなか",
      sentAt: MOCK_TIME_ORIGIN + 59_000,
    },
    { ...base, id: "origin", text: "起点と同じ時刻", username: "Suzuki", sentAt: MOCK_TIME_ORIGIN },
    {
      ...base,
      id: "before",
      text: "起点より前",
      username: "ういろ",
      sentAt: MOCK_TIME_ORIGIN - 30_000,
    },
    { ...base, id: "no-text", text: null, username: "たなか", sentAt: MOCK_TIME_ORIGIN + 120_000 },
    {
      ...base,
      id: "same-time-1",
      kind: "atsui",
      text: "同じ送信時刻の1件目",
      username: null,
      sentAt: MOCK_TIME_ORIGIN + 180_000,
    },
    {
      ...base,
      id: "same-time-2",
      kind: "naichau",
      text: "同じ送信時刻の2件目",
      username: null,
      sentAt: MOCK_TIME_ORIGIN + 180_000,
    },
    {
      ...base,
      id: "long-text",
      text: "あ".repeat(50) + "A".repeat(50),
      username: "W".repeat(20),
      sentAt: MOCK_TIME_ORIGIN + 240_000,
    },
  ];
}
