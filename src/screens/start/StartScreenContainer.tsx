import { type ReactNode, useState } from "react";
import { readJoinRecord, saveJoinRecord } from "./join-record";
import { StartScreen } from "./StartScreen";

// state は参加リンクの画面を切り替える部分（JoinSwitch）が、発表を引いた応答と WebSocket のメッセージから渡す。
// 終了した発表はそこで振り返り画面を出すので、state に終了は来ない
export function StartScreenContainer({
  joinCode,
  state,
  started,
  renderComment,
}: {
  joinCode: string;
  state: "preparing" | "presenting";
  // 一度始まった発表か。準備に戻っている間の待機の表示を変える
  started: boolean;
  renderComment: (username: string) => ReactNode;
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
  if (state === "preparing") return <StartScreen view="waiting" resuming={started} />;
  return renderComment(record.username);
}
