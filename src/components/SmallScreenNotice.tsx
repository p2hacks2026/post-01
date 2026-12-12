import { cardClass } from "./card";

export function SmallScreenNotice() {
  return (
    <main data-small-screen-notice className="flex min-h-dvh bg-dark-bg p-4">
      <div
        className={`${cardClass} m-auto flex max-w-full flex-col gap-4 text-center leading-[normal]`}
      >
        <h1 className="text-[28px] font-bold">
          この画面はお使いの画面サイズではご利用いただけません
        </h1>
        <p className="text-light-border">パソコンやタブレット等の大きな画面でご利用ください</p>
      </div>
    </main>
  );
}
