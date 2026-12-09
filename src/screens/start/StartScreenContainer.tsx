import { useState } from "react";
import { readJoinRecord, saveJoinRecord } from "./join-record";
import { StartScreen } from "./StartScreen";

// 終了した発表はルートが閲覧専用のコメント画面を出すので、state に終了は来ない
// TODO: 参加リンクのルートに組み込み、サーバーから取った発表の状態を渡す
export function StartScreenContainer({
  joinCode,
  state,
}: {
  joinCode: string;
  state: "preparing" | "presenting";
}) {
  const [record, setRecord] = useState(() => readJoinRecord(joinCode));

  if (record === null) {
    return (
      <StartScreen
        view="form"
        onJoin={(username) => {
          const joined = { username };
          saveJoinRecord(joinCode, joined);
          setRecord(joined);
        }}
      />
    );
  }
  if (state === "preparing") return <StartScreen view="waiting" />;
  return <CommentScreenPlaceholder username={record.username} />;
}

// TODO: コメント画面に差し替える
function CommentScreenPlaceholder({ username }: { username: string }) {
  return (
    <main className="min-h-dvh bg-light-bg p-4 text-light-text">
      <p>コメント画面（仮）</p>
      <p>ユーザーネーム: {username === "" ? "（空）" : username}</p>
    </main>
  );
}
