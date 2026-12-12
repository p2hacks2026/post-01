import { EXCLAMATION_KIND_IDS } from "@shared/exclamation-kinds";
import { expect, test } from "vitest";
import {
  buildHtmlExport,
  type HtmlExportExclamation,
  type HtmlExportInput,
} from "./buildHtmlExport";

const ICON = "data:image/svg+xml;base64,PHN2Zy8+";
const SLIDE_IMAGE = "data:image/webp;base64,AAAA";

function exclamation(overrides: Partial<HtmlExportExclamation> = {}): HtmlExportExclamation {
  return {
    id: "e1",
    slideNumber: 1,
    position: { x: 0.25, y: 0.5 },
    kind: "wa",
    text: "おもしろい",
    username: "びっくりくん",
    sentAt: 0,
    time: "00:12",
    reactionCounts: [],
    ...overrides,
  };
}

function input(overrides: Partial<HtmlExportInput> = {}): HtmlExportInput {
  return {
    title: "発表",
    presentationName: "P2HACKS2026",
    presenterName: "FUtureNova",
    presentationTime: "12月13日　発表時間：6分30秒",
    slides: [{ imageDataUrl: SLIDE_IMAGE, textlessCounts: [], exclamations: [exclamation()] }],
    words: [{ label: "おもしろい", x: 0, y: 0, fontSize: 64, color: "#ff2d42" }],
    kindIconDataUrls: Object.fromEntries(
      EXCLAMATION_KIND_IDS.map((id) => [id, ICON]),
    ) as HtmlExportInput["kindIconDataUrls"],
    fontFaceCss: "",
    ...overrides,
  };
}

// 一覧の行1つ分の HTML
function rowsOf(html: string): string[] {
  return html.match(/<button type="button" class="row"[\s\S]*?<\/button>/g) ?? [];
}

test("ファイルの外を指す URL を含まない", () => {
  const html = buildHtmlExport(input());
  // 属性の中の " は &quot; になる
  const urls = [
    ...html.matchAll(/(?:src|href)="([^"]*)"/g),
    ...html.matchAll(/url\((?:&quot;|")?([^)]*)\)/g),
  ]
    .map((match) => match[1])
    // スライドの一覧のリンクは、同じファイルの中のまとまりを指す
    .filter((url) => !url?.startsWith("#"));
  // スライドの画像1枚と、種類のアイコン6個
  expect(urls).toHaveLength(7);
  expect(urls.every((url) => url?.startsWith("data:"))).toBe(true);
  expect(html).not.toMatch(/@import|<link|<script[^>]*\ssrc=/);
});

test("文章とユーザーネームの <script> は、タグにならず文字として出る", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        {
          imageDataUrl: SLIDE_IMAGE,
          textlessCounts: [],
          exclamations: [
            exclamation({
              text: "<script>alert(1)</script>",
              username: '"><img src=x onerror=alert(1)>',
            }),
          ],
        },
      ],
      words: [{ label: "<script>alert(1)</script>", x: 0, y: 0, fontSize: 20, color: "#ff2d42" }],
    }),
  );
  // ファイルに入れた動きのスクリプトだけが <script> になる
  expect(html.match(/<script/g)).toHaveLength(1);
  expect(html).not.toContain("<img src=x");
  expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  expect(html).toContain("&quot;&gt;&lt;img src=x onerror=alert(1)&gt;");
});

test("「！」が1件もないスライドも、まとまりを出し、一覧の枠は出さずに幅だけ空ける", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        { imageDataUrl: SLIDE_IMAGE, textlessCounts: [], exclamations: [exclamation()] },
        { imageDataUrl: "data:image/webp;base64,BBBB", textlessCounts: [], exclamations: [] },
      ],
    }),
  );
  expect(html).toContain('aria-label="スライド 2"');
  expect(html).toContain('src="data:image/webp;base64,BBBB"');
  expect(html.match(/<ol class="rows">/g)).toHaveLength(1);
  expect(html.match(/<div class="rows-space"><\/div>/g)).toHaveLength(1);
});

test("文章のない「！」だけのスライドは、一覧の枠を出さずに幅だけ空ける", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        {
          imageDataUrl: SLIDE_IMAGE,
          textlessCounts: [],
          exclamations: [exclamation({ text: null })],
        },
      ],
    }),
  );
  expect(html).not.toContain('<ol class="rows">');
  expect(html).toContain('<div class="rows-space"></div>');
});

test("文章のない「！」は、一覧の行に出さず、「○」とアイコンだけの吹き出しと個数には出す", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        {
          imageDataUrl: SLIDE_IMAGE,
          textlessCounts: [],
          exclamations: [exclamation({ id: "a" }), exclamation({ id: "b", text: null })],
        },
      ],
    }),
  );
  expect(rowsOf(html).map((row) => row.match(/data-exclamation-id="([^"]+)"/)?.[1])).toEqual(["a"]);
  expect(html).toContain('class="marker" data-exclamation-id="b"');
  expect(html.match(/class="callout-text"/g)).toHaveLength(1);
  expect(html).toContain('class="count-number">2</span><span class="count-name">ワァ！');
});

test("ユーザーネームのない「！」は、ゲストと出す", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        {
          imageDataUrl: SLIDE_IMAGE,
          textlessCounts: [],
          exclamations: [exclamation({ username: null })],
        },
      ],
    }),
  );
  expect(rowsOf(html)[0]).toContain("ゲスト");
});

test("コメントの行に、付いたリアクションの件数を受け取った順に出し、付いていない行には出さない", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        {
          imageDataUrl: SLIDE_IMAGE,
          textlessCounts: [],
          exclamations: [
            exclamation({
              id: "a",
              reactionCounts: [
                { kindId: "wa", count: 5 },
                { kindId: "omoshiroi", count: 2 },
              ],
            }),
            exclamation({ id: "b" }),
          ],
        },
      ],
    }),
  );
  const [withReactions, without] = rowsOf(html);
  const reactions = withReactions?.match(/<li class="reaction">[\s\S]*?<\/li>/g) ?? [];
  expect(reactions.map((reaction) => reaction.match(/aria-label="([^"]+)"/)?.[1])).toEqual([
    "ワァ！",
    "オモシロイ！",
  ]);
  expect(reactions.map((reaction) => reaction.replace(/<[^>]*>/g, ""))).toEqual(["5", "2"]);
  expect(without).not.toContain("reactions");
});

test("「！の個数」は、すべてのスライドの「！」を種類ごとに数え、0件の種類も出す", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        {
          imageDataUrl: SLIDE_IMAGE,
          textlessCounts: [],
          exclamations: [exclamation({ id: "a" }), exclamation({ id: "b", kind: "atsui" })],
        },
        {
          imageDataUrl: "data:image/webp;base64,BBBB",
          textlessCounts: [],
          exclamations: [exclamation({ id: "c" })],
        },
      ],
    }),
  );
  const counts = [
    ...html.matchAll(/class="count-number">(\d+)<\/span><span class="count-name">([^<]+)</g),
  ].map((match) => `${match[2]}${match[1]}`);
  expect(counts).toEqual([
    "ワァ！2",
    "アツイ！1",
    "オモシロイ！0",
    "ナルホド！0",
    "ナイチャウ！0",
    "キニナル！0",
  ]);
});

test("日付と発表した長さは、受け取った文字列をそのまま出す", () => {
  expect(buildHtmlExport(input())).toContain("12月13日　発表時間：6分30秒");
});

test("スライドの一覧の1枚ごとに、同じ番号のまとまりへのリンクを出す", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        { imageDataUrl: SLIDE_IMAGE, textlessCounts: [], exclamations: [exclamation()] },
        { imageDataUrl: "data:image/webp;base64,BBBB", textlessCounts: [], exclamations: [] },
      ],
    }),
  );
  const links = [...html.matchAll(/class="thumb-link" href="#([^"]+)"/g)].map((match) => match[1]);
  expect(links).toEqual(["slide-1", "slide-2"]);
  for (const id of links) expect(html).toContain(`<section id="${id}"`);
});

test("スライドの一覧の件数は、「！」が1件以上のスライドにだけ出す", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        {
          imageDataUrl: SLIDE_IMAGE,
          textlessCounts: [],
          exclamations: [exclamation({ id: "a" }), exclamation({ id: "b" })],
        },
        { imageDataUrl: "data:image/webp;base64,BBBB", textlessCounts: [], exclamations: [] },
      ],
    }),
  );
  expect([...html.matchAll(/class="thumb-count"[^>]*>(\d+)</g)].map((match) => match[1])).toEqual([
    "2",
  ]);
});

test("スライドの一覧の画像には data URL を入れず、ファイルに同じ画像を2回入れない", () => {
  const html = buildHtmlExport(input());
  expect(html.split(SLIDE_IMAGE)).toHaveLength(2);
  expect(html).toContain('data-thumbnail-of="slide-1"');
});

test("書体の CSS に </style> があっても、<style> の外に出ない", () => {
  const html = buildHtmlExport(input({ fontFaceCss: "a{}</style><script>alert(1)</script>" }));
  // <script> は <style> の中の文字のままになる
  expect(html).not.toContain("</style><script>alert(1)");
  expect(html).toMatch(/<style>a\{\}<\/[^s][^<]*<script>alert\(1\)<\/script><\/style>/);
});

test("ワードクラウドの言葉は、決めた位置と大きさと色で SVG の text に書く", () => {
  const html = buildHtmlExport(
    input({ words: [{ label: "おもしろい", x: -120.5, y: 30, fontSize: 40, color: "#ff2d42" }] }),
  );
  expect(html).toContain('<svg class="cloud-words" viewBox="-519 -154 1038 308">');
  expect(html).toContain(
    '<text x="-120.5" y="30" text-anchor="middle" font-size="40" fill="#ff2d42">おもしろい</text>',
  );
});

// 見出しの行1つ分の HTML
function headingsOf(html: string): string[] {
  return html.match(/<div class="slide-heading">[\s\S]*?<\/p>(?:<ul[\s\S]*?<\/ul>)?<\/div>/g) ?? [];
}

test("見出しの行に、何枚目かと全体の枚数を出し、渡された文章のない「！」の数をその順で出す", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        {
          imageDataUrl: SLIDE_IMAGE,
          exclamations: [],
          textlessCounts: [
            { kindId: "naichau", count: 2 },
            { kindId: "wa", count: 1 },
          ],
        },
        { imageDataUrl: SLIDE_IMAGE, exclamations: [], textlessCounts: [] },
      ],
    }),
  );
  const [first, second] = headingsOf(html);

  // 文字として読んだときも「1 / 2」になる
  expect(first).toContain(
    '<span class="slide-number-current">1</span><span class="slide-number-total"> / 2</span>',
  );
  expect(
    [...(first ?? "").matchAll(/aria-label="([^"]+)"[^>]*><\/span>(\d+)<\/li>/g)].map((match) => [
      match[1],
      match[2],
    ]),
  ).toEqual([
    ["ナイチャウ！", "2"],
    ["ワァ！", "1"],
  ]);
  // 数が空のスライドは番号だけを出す
  expect(second).toContain('<span class="slide-number-current">2</span>');
  expect(second).not.toContain("<ul");
});

test("位置のない「！」は、一覧に送信の順で並び、行はボタンにせず、「○」と吹き出しを出さない", () => {
  const html = buildHtmlExport(
    input({
      slides: [
        {
          imageDataUrl: SLIDE_IMAGE,
          textlessCounts: [],
          exclamations: [
            exclamation({ id: "a", text: "前" }),
            exclamation({ id: "b", position: null, text: "位置なし" }),
            exclamation({ id: "c", text: "後" }),
          ],
        },
      ],
    }),
  );
  const bodies = [...html.matchAll(/class="row-body">([^<]*)</g)].map((match) => match[1]);
  expect(bodies).toEqual(["前", "位置なし", "後"]);
  expect(rowsOf(html).map((row) => row.match(/data-exclamation-id="([^"]+)"/)?.[1])).toEqual([
    "a",
    "c",
  ]);
  expect(html).toMatch(/<div class="row">(?:(?!<\/li>)[\s\S])*位置なし/);
  expect(html).not.toContain('data-exclamation-id="b"');
});
