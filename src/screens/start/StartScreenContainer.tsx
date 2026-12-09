import type { PresentationState } from "@shared/presentation";
import { useState } from "react";
import { readJoinRecord, saveJoinRecord, type JoinRecord } from "./join-record";
import { StartScreen } from "./StartScreen";

type StartScreenContainerProps = {
  joinCode: string;
  // 終了した発表は、ルートが閲覧専用のコメント画面を出すので、この画面には来ない
  // TODO(#131): 参加リンクのルートに組み込み、サーバーから取った発表の状態を渡す
  state: Exclude<PresentationState, "ended">;
};

export function StartScreenContainer({ joinCode, state }: StartScreenContainerProps) {
  // 別の発表に替わったとき、参加の記録を読み直し、入力欄を空から始めるために作り直す
  return <JoinFlow key={joinCode} joinCode={joinCode} state={state} />;
}

function JoinFlow({ joinCode, state }: StartScreenContainerProps) {
  const [record, setRecord] = useState<JoinRecord | null>(() => readJoinRecord(joinCode));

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

// TODO(#93): コメント画面に差し替える。ユーザーネームは空のまま参加すると空の文字列になる
function CommentScreenPlaceholder({ username }: { username: string }) {
  return (
    <main className="min-h-dvh bg-light-bg p-4 text-light-text">
      <p>コメント画面（仮）</p>
      <p>ユーザーネーム: {username === "" ? "（空）" : username}</p>
    </main>
  );
}
