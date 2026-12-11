import { usePersistentNotice } from "../../components/Notice";
import type { ConnectionStatus } from "./connection";

// 切れている間は、ほかの画面の失敗の知らせで隠さない
export function ConnectionLostNotice({ status }: { status: ConnectionStatus }) {
  usePersistentNotice(status === "reconnecting" ? "接続が切れました。再接続しています…" : null, {
    hidesOthers: true,
  });
  return null;
}
