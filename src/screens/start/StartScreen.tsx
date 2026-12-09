import { USERNAME_MAX_LENGTH } from "@shared/limits";
import { useState, type ReactNode } from "react";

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
      className={`m-auto flex w-full max-w-130 flex-col items-center bg-light-bg p-12 leading-[normal] ${className}`}
    >
      {children}
    </div>
  );
}

function JoinCard({ onJoin }: { onJoin: (username: string) => void }) {
  const [username, setUsername] = useState("");

  return (
    <Card className="gap-12 rounded-[20px]">
      {/* TODO: デザインのフレームの見出しが仮の「Service Title」なので、サービス名が決まったら差し替える */}
      <h1 className="text-[40px] font-bold text-black">Service Title</h1>
      {/* 入力欄で Enter を押したときの送信は、form の暗黙の送信に任せる。日本語の変換を確定する Enter では送信されない */}
      <form
        className="flex w-full flex-col items-center gap-12"
        onSubmit={(event) => {
          event.preventDefault();
          onJoin(username.trim());
        }}
      >
        {/* TODO: 字数の表示（今の字数と上限）は、デザインのフレームに足されてから作る */}
        <label className="flex w-full flex-col gap-2">
          ユーザーネーム
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            maxLength={USERNAME_MAX_LENGTH}
            placeholder="ゲスト"
            autoComplete="off"
            className="w-full rounded-lg border-2 border-light-border p-4 text-xl/[normal] placeholder:text-light-text-placeholder"
          />
        </label>
        <button
          type="submit"
          className="h-12 w-40 rounded-lg bg-primary text-xl font-bold text-white"
        >
          参加
        </button>
      </form>
    </Card>
  );
}

function WaitingCard() {
  return (
    <Card className="gap-2 rounded-2xl text-center">
      <h1 className="text-xl/[normal] font-bold">発表が始まるまでお待ちください</h1>
      <p className="text-light-text-muted">始まると、この画面が自動で切り替わります</p>
    </Card>
  );
}
