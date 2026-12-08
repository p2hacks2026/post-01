import { USERNAME_MAX_LENGTH } from "@shared/limits";
import { useId, useState, type ReactNode } from "react";

export type StartScreenProps =
  | { view: "form"; onJoin: (username: string) => void }
  | { view: "waiting" };

export function StartScreen(props: StartScreenProps) {
  return (
    <main className="relative flex min-h-dvh bg-base p-4 text-light-text">
      <Background />
      {props.view === "form" ? <JoinCard onJoin={props.onJoin} /> : <WaitingCard />}
    </main>
  );
}

// 帯と円の位置は、1440×900 のフレームでの中心を、画面の中央からのずれに直したもの
function Background() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 332.151 1216.8"
        className="absolute top-[calc(50%-63px)] left-[calc(50%-439px)] h-[1217px] w-[332px] -translate-1/2 -rotate-[53.74deg] fill-primary"
      >
        <path d="M0.0559455 77.9796C-1.57124 35.403 32.5046 0 75.1123 0H257.039C299.647 0 333.723 35.403 332.096 77.9796L291.333 1144.56C289.792 1184.89 256.644 1216.8 216.277 1216.8H115.874C75.5079 1216.8 42.3597 1184.89 40.8181 1144.56L0.0559455 77.9796Z" />
      </svg>
      <div className="absolute top-[calc(50%+485px)] left-[calc(50%+309px)] size-[338px] -translate-1/2 rounded-full bg-primary" />
    </div>
  );
}

function Card({ className, children }: { className: string; children: ReactNode }) {
  // justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない
  return (
    <div
      className={`relative m-auto flex w-full max-w-lg flex-col items-center rounded-2xl bg-light-bg p-12 ${className}`}
    >
      {children}
    </div>
  );
}

function JoinCard({ onJoin }: { onJoin: (username: string) => void }) {
  const [username, setUsername] = useState("");
  const counterId = useId();

  return (
    <Card className="gap-12">
      <h1 className="text-4xl font-bold">Service Title</h1>
      {/* 入力欄で Enter を押したときの送信は、form の暗黙の送信に任せる。日本語の変換を確定する Enter では送信されない */}
      <form
        className="flex w-full flex-col items-center gap-12"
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
              className="w-full rounded-lg border-2 border-light-border p-4 text-xl placeholder:text-light-text-placeholder"
            />
          </label>
          {/* maxLength も length も UTF-16 のコード単位で数えるので、絵文字は 2 字になるが、表示が上限を超えることはない */}
          <p id={counterId} className="text-right text-sm text-light-text-muted">
            {username.length}/{USERNAME_MAX_LENGTH}
          </p>
        </div>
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
    <Card className="gap-2 text-center">
      <h1 className="text-xl font-bold">発表が始まるまでお待ちください</h1>
      <p className="text-light-text-muted">始まると、この画面が自動で切り替わります</p>
    </Card>
  );
}
