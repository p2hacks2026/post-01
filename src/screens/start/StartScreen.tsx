import { USERNAME_MAX_LENGTH } from "@shared/limits";
import { useId, useState, type ReactNode } from "react";

export type StartScreenProps =
  | { view: "form"; onJoin: (username: string) => void }
  | { view: "waiting" };

export function StartScreen(props: StartScreenProps) {
  return (
    <main className="flex min-h-dvh bg-base-bg p-4 text-light-text">
      {props.view === "form" ? <JoinCard onJoin={props.onJoin} /> : <WaitingCard />}
    </main>
  );
}

function Card({ className, children }: { className: string; children: ReactNode }) {
  // justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない
  return (
    <div
      className={`m-auto flex w-full max-w-lg flex-col items-center rounded-2xl bg-light-bg ${className}`}
    >
      {children}
    </div>
  );
}

function JoinCard({ onJoin }: { onJoin: (username: string) => void }) {
  const [username, setUsername] = useState("");
  const counterId = useId();

  return (
    <Card className="px-12 pt-28 pb-12">
      {/* 入力欄で Enter を押したときの送信は、form の暗黙の送信に任せる。日本語の変換を確定する Enter では送信されない */}
      <form
        className="flex w-full flex-col items-center gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          onJoin(username.trim());
        }}
      >
        <div className="flex w-full flex-col gap-2">
          <label className="flex flex-col gap-2">
            ユーザーネーム
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              maxLength={USERNAME_MAX_LENGTH}
              placeholder="ゲスト"
              autoComplete="off"
              aria-describedby={counterId}
              className="w-full rounded-md border border-light-border p-4 text-xl placeholder:text-light-text-placeholder"
            />
          </label>
          {/* maxLength も length も UTF-16 のコード単位で数えるので、絵文字は 2 字になるが、表示が上限を超えることはない */}
          <p id={counterId} className="text-right text-sm text-light-text-muted">
            {username.length}/{USERNAME_MAX_LENGTH}
          </p>
        </div>
        <button
          type="submit"
          className="h-18 w-46 rounded-md bg-primary font-bold text-white shadow-[2px_2px_4px_rgb(0_0_0/0.25)]"
        >
          入場
        </button>
      </form>
    </Card>
  );
}

function WaitingCard() {
  return (
    <Card className="gap-2 p-12 text-center">
      <h1 className="text-xl font-bold">発表が始まるまでお待ちください</h1>
      <p className="text-light-text-muted">始まると、この画面が自動で切り替わります</p>
    </Card>
  );
}
