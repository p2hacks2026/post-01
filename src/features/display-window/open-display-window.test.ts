import { afterEach, expect, test, vi } from "vitest";
import { openDisplayWindow } from "./open-display-window";

const JOIN_CODE = "ABC123";
const DISPLAY_URL = "https://example.com/screen/ABC123";
const OPENER_BACKGROUND = "rgb(30, 30, 30)";

// window.open が返すウィンドウ。href を読むと例外を投げるものは、別のオリジンへ移ったウィンドウを表す
function fakeWindow(href: string | (() => never)) {
  const location = {
    _href: href,
    get href(): string {
      return typeof this._href === "function" ? this._href() : this._href;
    },
    set href(value: string) {
      this._href = value;
    },
  };
  const document = { documentElement: { style: { backgroundColor: "" } } };
  return { location, document, focus: vi.fn<() => void>() };
}

function stubOpen(returned: ReturnType<typeof fakeWindow> | null) {
  const open = vi.fn<() => unknown>(() => returned);
  vi.stubGlobal("window", { open });
  vi.stubGlobal("location", { origin: "https://example.com" });
  vi.stubGlobal("document", { documentElement: {} });
  vi.stubGlobal("getComputedStyle", () => ({ backgroundColor: OPENER_BACKGROUND }));
  return open;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("発表画面のウィンドウがないときは、新しく開いたウィンドウで表示用 URL を開く", () => {
  const opened = fakeWindow("about:blank");
  stubOpen(opened);

  expect(openDisplayWindow(JOIN_CODE)).toBe(true);
  expect(opened.location.href).toBe(DISPLAY_URL);
  expect(opened.focus).toHaveBeenCalled();
});

test("新しく開いたウィンドウは、表示用 URL を読み込む前に開いた側と同じ背景で塗る", () => {
  const opened = fakeWindow("about:blank");
  stubOpen(opened);

  openDisplayWindow(JOIN_CODE);
  expect(opened.document.documentElement.style.backgroundColor).toBe(OPENER_BACKGROUND);
});

test("同じ発表の発表画面をすでに開いているときは、読み込み直さずに前に出す", () => {
  const opened = fakeWindow(DISPLAY_URL);
  const setHref = vi.spyOn(opened.location, "href", "set");
  const open = stubOpen(opened);

  expect(openDisplayWindow(JOIN_CODE)).toBe(true);
  // 同じ名前のウィンドウを探させるため、URL は空で開く
  expect(open).toHaveBeenCalledWith("", expect.any(String), expect.any(String));
  expect(setHref).not.toHaveBeenCalled();
  expect(opened.focus).toHaveBeenCalled();
});

test("発表画面のウィンドウがほかの発表を開いているときは、表示用 URL に移す", () => {
  const opened = fakeWindow("https://example.com/screen/XYZ789");
  stubOpen(opened);

  expect(openDisplayWindow(JOIN_CODE)).toBe(true);
  expect(opened.location.href).toBe(DISPLAY_URL);
});

test("発表画面のウィンドウが別のオリジンへ移っていても、表示用 URL に移す", () => {
  const opened = fakeWindow(() => {
    throw new DOMException("Blocked a frame", "SecurityError");
  });
  stubOpen(opened);

  expect(openDisplayWindow(JOIN_CODE)).toBe(true);
  expect(opened.location.href).toBe(DISPLAY_URL);
});

test("ブラウザが別のウィンドウを開かせなかったときは、開けなかったと返す", () => {
  stubOpen(null);

  expect(openDisplayWindow(JOIN_CODE)).toBe(false);
});
