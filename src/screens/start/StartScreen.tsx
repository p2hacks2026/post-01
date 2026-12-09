import { USERNAME_MAX_LENGTH } from "@shared/limits";
import { useState, type ReactNode } from "react";

export type StartScreenProps =
  | { view: "form"; onJoin: (username: string) => void }
  | { view: "waiting" };

export function StartScreen(props: StartScreenProps) {
  return (
    <main className="relative flex min-h-dvh overflow-hidden bg-base-bg p-4 text-light-text">
      {props.view === "form" ? (
        <>
          <ExclamationBackdrop />
          <JoinCard onJoin={props.onJoin} />
        </>
      ) : (
        <WaitingCard />
      )}
    </main>
  );
}

function ExclamationBackdrop() {
  // デザインのフレーム（1440×900）での位置を、画面の中央からの距離に直してある。画面の大きさが変わっても、カードとの位置の関係が変わらない
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1572.95 1278.71"
      className="absolute top-[calc(50%-557px)] left-[calc(50%-1028px)] h-[1278.71px] w-[1572.95px] fill-primary"
    >
      <path d="M1436.69 906.22C1511.95 961.429 1528.2 1067.19 1472.99 1142.45C1417.78 1217.71 1312.01 1233.96 1236.76 1178.75C1161.5 1123.54 1145.25 1017.77 1200.46 942.518C1255.67 867.261 1361.43 851.01 1436.69 906.22Z" />
      <path d="M62.9077 313.893C27.6159 290.02 19.2269 241.604 44.4299 207.25L152.042 60.5627C177.245 26.2083 225.947 19.6744 259.313 46.1711L1095.18 709.932C1126.79 735.035 1132.91 780.635 1109.03 813.182L1049.64 894.136C1025.76 926.684 980.431 934.538 946.996 911.921L62.9077 313.893Z" />
    </svg>
  );
}

function Card({ className, children }: { className: string; children: ReactNode }) {
  // justify-center で中央に置くと、画面の高さが足りないときに上にはみ出した分へスクロールできない
  return (
    <div
      className={`relative m-auto flex w-full max-w-130 flex-col items-center bg-light-bg p-12 leading-[normal] ${className}`}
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
