import { useState } from "react";
import { cardClass, cardInputClass } from "../../components/card";
import { PremoteLogo } from "../../components/PremoteLogo";

const buttonClass = "h-12 w-40 cursor-pointer rounded-lg text-xl font-bold text-dark-text";

export function EntryScreen({
  notFound,
  onCodeChange,
  onJoin,
  onPresent,
}: {
  notFound: boolean;
  onCodeChange: () => void;
  onJoin: (input: string) => void;
  onPresent: () => void;
}) {
  const [code, setCode] = useState("");

  return (
    <main className="flex min-h-dvh bg-dark-bg p-4">
      {/* justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない */}
      <div
        className={`${cardClass} m-auto flex max-w-full flex-col items-center gap-8 leading-[normal]`}
      >
        <h1 className="flex text-[28px]">
          <PremoteLogo tone="dark" />
        </h1>
        {/* Enter での送信は form に任せる（日本語の変換を確定する Enter では送信されない） */}
        <form
          className="flex w-full flex-col items-center gap-8"
          onSubmit={(event) => {
            event.preventDefault();
            onJoin(code);
          }}
        >
          <div className="flex w-full flex-col gap-2">
            <label className="flex flex-col gap-2">
              参加コード
              <input
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  onCodeChange();
                }}
                placeholder="ABC-DEF"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-invalid={notFound}
                aria-describedby={notFound ? "join-code-error" : undefined}
                className={cardInputClass}
              />
            </label>
            {notFound && (
              <p id="join-code-error" role="alert" className="text-error">
                参加コードが見つかりません
              </p>
            )}
          </div>
          <button type="submit" className={`${buttonClass} bg-primary`}>
            発表を見る
          </button>
        </form>
        <div className="flex w-full items-center gap-3 text-sm text-dark-text-muted before:flex-1 before:border-t before:border-dark-border after:flex-1 after:border-t after:border-dark-border">
          または
        </div>
        <button
          type="button"
          onClick={onPresent}
          className={`${buttonClass} border-2 border-dark-border bg-dark-bg`}
        >
          発表する
        </button>
      </div>
    </main>
  );
}
