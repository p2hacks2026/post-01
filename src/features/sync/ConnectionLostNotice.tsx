import { Notice } from "../../components/Notice";
import type { ConnectionStatus } from "./connection";

export function ConnectionLostNotice({ status }: { status: ConnectionStatus }) {
  if (status !== "reconnecting") return null;
  return <Notice>接続が切れました。再接続しています…</Notice>;
}
