import { useState } from "react";
import { CommentScreenContainer } from "../comment/CommentScreenContainer";
import { readJoinRecord, saveJoinRecord } from "./join-record";
import { StartScreen } from "./StartScreen";

// state は参加リンクの画面を切り替える部分（JoinSwitch）が、発表を引いた応答と WebSocket のメッセージから渡す。
// 終了した発表はそこで閲覧専用のコメント画面を出すので、state に終了は来ない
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
  return (
    <CommentScreenContainer view="presenting" joinCode={joinCode} username={record.username} />
  );
}
