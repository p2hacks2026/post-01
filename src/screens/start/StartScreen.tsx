import { USERNAME_MAX_LENGTH } from "@shared/limits";
import { cardClass, cardInputClass } from "../../components/card";
import { PremoteLogo } from "../../components/PremoteLogo";
import { useId, useState, type ReactNode } from "react";

type StartScreenProps = { view: "form"; onJoin: (username: string) => void } | { view: "waiting" };

export function StartScreen(props: StartScreenProps) {
  return (
    <main className="flex min-h-dvh bg-dark-bg p-4">
      {props.view === "form" ? <JoinCard onJoin={props.onJoin} /> : <WaitingCard />}
    </main>
  );
}

function Card({ className, children }: { className: string; children: ReactNode }) {
  // justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない
  // スマホの幅で語の途中で折り返さないよう、<wbr> の位置でだけ折り返す
  return (
    <div
      className={`${cardClass} m-auto flex max-w-full flex-col items-center leading-[normal] wrap-anywhere [word-break:keep-all] ${className}`}
    >
      {children}
    </div>
  );
}

function JoinCard({ onJoin }: { onJoin: (username: string) => void }) {
  const [username, setUsername] = useState("");
  const noteId = useId();

  return (
    <Card className="gap-8">
      <h1 className="flex text-[28px]">
        <PremoteLogo tone="dark" />
      </h1>
      {/* Enter での送信は form に任せる（日本語の変換を確定する Enter では送信されない） */}
      <form
        className="flex w-full flex-col items-center gap-8"
        onSubmit={(event) => {
          event.preventDefault();
          onJoin(username.trim());
        }}
      >
        <div className="flex w-full flex-col gap-2">
          <label className="flex flex-col gap-2">
            ユーザーネーム（任意）
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              maxLength={USERNAME_MAX_LENGTH}
              autoComplete="off"
              aria-describedby={noteId}
              className={cardInputClass}
            />
          </label>
          <p id={noteId} className="text-light-border">
            空欄のときは
            <wbr />
            『匿名』と
            <wbr />
            表示されます
          </p>
        </div>
        <button
          type="submit"
          className="h-12 w-40 rounded-lg bg-primary text-xl font-bold text-dark-text"
        >
          参加
        </button>
      </form>
    </Card>
  );
}

function WaitingCard() {
  return (
    <Card className="gap-4 text-center">
      <h1 className="text-[28px] font-bold">
        発表が
        <wbr />
        始まるまで
        <wbr />
        お待ち
        <wbr />
        ください
      </h1>
      <p className="text-light-border">
        始まると、
        <wbr />
        この画面が
        <wbr />
        自動で
        <wbr />
        切り替わります
      </p>
    </Card>
  );
}
