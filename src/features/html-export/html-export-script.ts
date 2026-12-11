// 押したときの動きは HTML 出力の md と振り返り画面の md にしたがう。
// 一覧の行かスライド上の「！」を押すと、その「！」を選ぶ。選んだ「！」の「○」・吹き出し・一覧の行は aria-pressed が
// true になり、html-export-style.ts が「○」の代わりに吹き出しを出して行を目立たせる。選んだ「！」をもう一度押すと元に戻す。
// スライドの一覧の画像は、ファイルに同じ data URL を2回入れないよう、開いたときにスライドのまとまりの画像から写す。
// ファイルは単独で開くので、ビルドを通さない素の JavaScript で書く
export const HTML_EXPORT_SCRIPT = `
for (const image of document.querySelectorAll("[data-thumbnail-of]")) {
  image.src = document.getElementById(image.dataset.thumbnailOf).querySelector(".slide-image").src;
}
document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-exclamation-id]");
  if (!target) return;
  const wasSelected = target.getAttribute("aria-pressed") === "true";
  for (const element of document.querySelectorAll('[aria-pressed="true"]')) {
    element.setAttribute("aria-pressed", "false");
  }
  if (wasSelected) return;
  const selector = '[data-exclamation-id="' + CSS.escape(target.dataset.exclamationId) + '"]';
  for (const element of document.querySelectorAll(selector)) {
    element.setAttribute("aria-pressed", "true");
  }
  if (!target.classList.contains("row")) {
    document.querySelector(".row" + selector).scrollIntoView({ block: "nearest" });
  }
});
`;
