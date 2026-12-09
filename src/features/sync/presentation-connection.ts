import { client } from "../../api";
import { type ConnectionHandlers, openConnection } from "./connection";

export type PresentationTarget =
  | { kind: "presenter"; presenterToken: string }
  | { kind: "screen"; joinCode: string }
  | { kind: "join"; joinCode: string };

function socketUrl(target: PresentationTarget): string {
  const { api } = client;
  let url: URL;
  switch (target.kind) {
    case "presenter":
      url = api.presenter[":presenterToken"].ws.$url({
        param: { presenterToken: target.presenterToken },
      });
      break;
    case "screen":
      url = api.screen[":joinCode"].ws.$url({ param: { joinCode: target.joinCode } });
      break;
    case "join":
      url = api.join[":joinCode"].ws.$url({ param: { joinCode: target.joinCode } });
      break;
  }
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return url.href;
}

export function connectPresentation(
  target: PresentationTarget,
  handlers: ConnectionHandlers,
): () => void {
  return openConnection(socketUrl(target), handlers);
}
