import { useState } from "react";
import { readJoinRecord, saveJoinRecord, type JoinRecord } from "./join-record";
import { StartScreen } from "./StartScreen";

// #47 が shared/ に置く型と同じ名前と値にしてある
export type PresentationState = "preparing" | "presenting" | "ended";

type StartScreenContainerProps = { joinLink: string; state: PresentationState };

export function StartScreenContainer({ joinLink, state }: StartScreenContainerProps) {
  // 終了した発表では、参加の記録の有無にかかわらず閲覧専用のコメント画面を出すので、記録を読まない
  if (state === "ended") return <ReadOnlyCommentScreenPlaceholder />;
  // 別の発表に替わったとき、参加の記録を読み直し、入力欄を空から始めるために作り直す
  return <JoinFlow key={joinLink} joinLink={joinLink} state={state} />;
}

function JoinFlow({
  joinLink,
  state,
}: {
  joinLink: string;
  state: Exclude<PresentationState, "ended">;
}) {
  const [record, setRecord] = useState<JoinRecord | null>(() => readJoinRecord(joinLink));

  if (record === null) {
    return (
      <StartScreen
        view="form"
        onJoin={(username) => {
          const joined = { username };
          saveJoinRecord(joinLink, joined);
          setRecord(joined);
        }}
      />
    );
  }
  if (state === "preparing") return <StartScreen view="waiting" />;
  return <CommentScreenPlaceholder username={record.username} />;
}

// コメント画面（#93）の仮の表示。ユーザーネームは空のまま参加すると空の文字列になる
function CommentScreenPlaceholder({ username }: { username: string }) {
  return (
    <main className="min-h-dvh bg-light-bg p-4 text-light-text">
      <p>コメント画面（仮）</p>
      <p>ユーザーネーム: {username === "" ? "（空）" : username}</p>
    </main>
  );
}

// 閲覧専用のコメント画面（#110）の仮の表示
function ReadOnlyCommentScreenPlaceholder() {
  return (
    <main className="min-h-dvh bg-light-bg p-4 text-light-text">
      <p>閲覧専用のコメント画面（仮）</p>
    </main>
  );
}
