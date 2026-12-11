import { useRef, useState } from "react";
import { client } from "../../api";
import { EntryScreen } from "./EntryScreen";
import { joinCodeFromInput } from "./join-code-input";

export function EntryScreenContainer({
  onJoin,
  onPresent,
}: {
  onJoin: (joinCode: string) => void;
  onPresent: () => void;
}) {
  const [notFound, setNotFound] = useState(false);
  const checking = useRef(false);

  // 見つからないと言うのは 404 のときだけにする。引けなかったときは、移った先の画面に結果を出させる
  async function join(input: string) {
    const joinCode = joinCodeFromInput(input);
    if (joinCode === null) {
      setNotFound(true);
      return;
    }
    if (checking.current) return;
    checking.current = true;
    try {
      const response = await client.api.join[":joinCode"]
        .$get({ param: { joinCode } })
        .catch(() => null);
      if (response?.status === 404) setNotFound(true);
      else onJoin(joinCode);
    } finally {
      checking.current = false;
    }
  }

  return (
    <EntryScreen
      notFound={notFound}
      onCodeChange={() => setNotFound(false)}
      onJoin={(input) => void join(input)}
      onPresent={onPresent}
    />
  );
}
