// 押したときの動きは HTML 出力の md と振り返り画面の md にしたがう。
// 一覧の行かスライド上の「！」を押すと、その「！」を選ぶ。位置のない「！」の行は data-exclamation-id を持たないので、押しても何も起きない。選んだ「！」の「○」・吹き出し・一覧の行は aria-pressed が
// true になり、html-export-style.ts が「○」の代わりに吹き出しを出して行を目立たせる。選んだ「！」をもう一度押すと元に戻す。
// スライドの一覧の画像は、ファイルに同じ data URL を2回入れないよう、開いたときにスライドのまとまりの画像から写す。
// いま見ているスライドは、振り返り画面と同じく、画面の上から本文の上の余白の分だけ下にある線より上端が上にある最後のまとまりとし、一覧のリンクの
// aria-current を true にする。上端が線から1px 下まではずれを許して届いたとみなす。
// ファイルは単独で開くので、ビルドを通さない素の JavaScript で書く
export const HTML_EXPORT_SCRIPT = `
for (const image of document.querySelectorAll("[data-thumbnail-of]")) {
  image.src = document.getElementById(image.dataset.thumbnailOf).querySelector(".slide-image").src;
}
{
  const page = document.querySelector(".page");
  const sections = [...document.querySelectorAll(".slide")];
  const thumbs = document.querySelector(".thumbs");
  let current = null;
  let scheduled = false;
  const update = () => {
    scheduled = false;
    // 文書全体がスクロールするので、線は画面の上から本文の上の余白の分だけ下にある
    const line = parseFloat(getComputedStyle(page).paddingTop);
    let next = null;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= line + 1) next = section;
    }
    if (next === current) return;
    if (current) document.querySelector('a[href="#' + current.id + '"]').removeAttribute("aria-current");
    current = next;
    if (!current) return;
    const link = document.querySelector('a[href="#' + current.id + '"]');
    link.setAttribute("aria-current", "true");
    const item = link.closest(".thumb").getBoundingClientRect();
    const view = thumbs.getBoundingClientRect();
    if (item.top < view.top || item.bottom > view.bottom) link.closest(".thumb").scrollIntoView({ block: "nearest" });
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  update();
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
