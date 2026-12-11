import { usePersistentNotice } from "../../components/Notice";
import type { ConnectionStatus } from "./connection";

export function ConnectionLostNotice({ status }: { status: ConnectionStatus }) {
  usePersistentNotice(status === "reconnecting" ? "接続が切れました。再接続しています…" : null);
  return null;
}
