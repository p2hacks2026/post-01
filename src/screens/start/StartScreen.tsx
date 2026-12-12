import { GUEST_NAME } from "@shared/exclamation";
import { USERNAME_MAX_LENGTH } from "@shared/limits";
import { cardClass, cardInputClass } from "../../components/card";
import { PremoteLogo } from "../../components/PremoteLogo";
import { useState, type ReactNode } from "react";

// waiting の resuming は、一度始まった発表が準備に戻っている間に true にする
type StartScreenProps =
  | { view: "form"; onJoin: (username: string) => void }
  | { view: "waiting"; resuming: boolean };

export function StartScreen(props: StartScreenProps) {
  return (
    <main className="flex min-h-dvh bg-dark-bg p-4">
      {props.view === "form" ? (
        <JoinCard onJoin={props.onJoin} />
      ) : (
        <WaitingCard resuming={props.resuming} />
      )}
    </main>
  );
}

function Card({ className, children }: { className: string; children: ReactNode }) {
  // justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない
  return (
    <div
      className={`${cardClass} m-auto flex max-w-full flex-col items-center leading-[normal] ${className}`}
    >
      {children}
    </div>
  );
}

function JoinCard({ onJoin }: { onJoin: (username: string) => void }) {
  const [username, setUsername] = useState("");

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
        <label className="flex w-full flex-col gap-2">
          ユーザーネーム（任意）
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            maxLength={USERNAME_MAX_LENGTH}
            placeholder={GUEST_NAME}
            autoComplete="off"
            className={cardInputClass}
          />
        </label>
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

function WaitingCard({ resuming }: { resuming: boolean }) {
  return (
    // スマホの幅で語の途中で折り返さないよう、<wbr> の位置でだけ折り返す
    <Card className="gap-4 text-center wrap-anywhere [word-break:keep-all]">
      <h1 className="text-[28px] font-bold">
        発表が
        <wbr />
        {resuming ? (
          // 「お待ち」と「ください」の間で折り返すと1行目が長くなるので、「お待ちください」はまとめる
          <>
            再開するまで
            <wbr />
            お待ちください
          </>
        ) : (
          <>
            始まるまで
            <wbr />
            お待ち
            <wbr />
            ください
          </>
        )}
      </h1>
      <p className="text-light-border">
        {resuming ? "再開すると、" : "始まると、"}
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
