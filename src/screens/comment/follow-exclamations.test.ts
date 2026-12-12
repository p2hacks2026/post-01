import type { AudienceExclamationList, Exclamation } from "@shared/exclamation";
import { expect, test } from "vitest";
import {
  type ConnectionListener,
  createConnectionListeners,
} from "../../features/sync/connection-listeners";
import { countsOf, mineOf, NO_REACTIONS, type CommentReactions } from "./comment-reactions";
import { followExclamations } from "./follow-exclamations";

function exclamation(id: string): Exclamation {
  return {
    id,
    slideNumber: 1,
    position: { x: 0.5, y: 0.5 },
    kind: "wa",
    text: null,
    username: null,
    sentAt: 0,
  };
}

type Pending = { resolve: (list: AudienceExclamationList | null) => void; reject: () => void };

function setup() {
  const connection = createConnectionListeners();
  const loads: Pending[] = [];
  let shown: readonly Exclamation[] = [];
  const added: Exclamation[] = [];
  let reactions: CommentReactions = NO_REACTIONS;
  let unlistened = 0;
  const stop = followExclamations(
    (listener: ConnectionListener) => {
      const unlisten = connection.listen(listener);
      return () => {
        unlistened++;
        unlisten();
      };
    },
    () =>
      new Promise((resolve, reject) => {
        loads.push({ resolve, reject: () => reject(new Error("failed")) });
      }),
    (change) => {
      shown = change(shown);
    },
    (change) => {
      reactions = change(reactions);
    },
    (item) => {
      added.push(item);
    },
  );
  const respond = async (
    index: number,
    ids: string[] | null,
    lists: Pick<AudienceExclamationList, "reactions" | "myReactions"> = {
      reactions: [],
      myReactions: [],
    },
  ) => {
    loads[index]!.resolve(
      ids && {
        exclamations: ids.map(exclamation),
        exclamationWords: [],
        timeOrigin: null,
        ...lists,
      },
    );
    await Promise.resolve();
  };
  const ids = () => shown.map((item) => item.id);
  const addedIds = () => added.map((item) => item.id);
  return {
    connection,
    loads,
    stop,
    respond,
    ids,
    addedIds,
    reactions: () => reactions,
    unlistened: () => unlistened,
  };
}

test("開いたら、つながるのを待たずに一覧を取って出す", async () => {
  const { loads, respond, ids } = setup();
  expect(loads).toHaveLength(1);
  await respond(0, ["a", "b"]);
  expect(ids()).toEqual(["a", "b"]);
});

test("つないだときとつなぎ直したときに一覧を取り直し、重なる「！」は1つにして間に送られた「！」を足す", async () => {
  const { connection, loads, respond, ids } = setup();
  await respond(0, ["a", "b"]);

  connection.onOpen(false);
  expect(loads).toHaveLength(2);
  await respond(1, ["a", "b", "c"]);
  expect(ids()).toEqual(["a", "b", "c"]);

  connection.onOpen(true);
  expect(loads).toHaveLength(3);
  await respond(2, ["a", "b", "c", "d"]);
  expect(ids()).toEqual(["a", "b", "c", "d"]);
});

test("一覧を取っている間に届いた「！」は、一覧と重なっても1つだけ残る", async () => {
  const { connection, respond, ids } = setup();
  connection.onMessage({ type: "exclamation_added", exclamation: exclamation("b") });
  await respond(0, ["a", "b"]);
  expect(ids()).toEqual(["b", "a"]);
});

test("「！」を持たないメッセージでは変わらない", () => {
  const { connection, ids } = setup();
  connection.onMessage({ type: "current_slide_changed", currentSlide: 2 });
  connection.onMessage({ type: "slides_changed" });
  expect(ids()).toEqual([]);
});

test("一覧が取れなかったときと発表が見つからないときは何も変えず、次につないだときに取り直す", async () => {
  const { connection, loads, respond, ids } = setup();
  loads[0]!.reject();
  await Promise.resolve();
  connection.onOpen(false);
  await respond(1, null);
  expect(ids()).toEqual([]);

  connection.onOpen(true);
  await respond(2, ["a"]);
  expect(ids()).toEqual(["a"]);
});

test("止めたあとは受け取るのをやめ、あとから届いた一覧も使わない", async () => {
  const { connection, stop, respond, ids, addedIds, unlistened } = setup();
  stop();
  expect(unlistened()).toBe(1);
  await respond(0, ["a"]);
  connection.onMessage({ type: "exclamation_added", exclamation: exclamation("b") });
  expect(ids()).toEqual([]);
  expect(addedIds()).toEqual([]);
});

test("一覧で取った「！」では onAdded を呼ばず、WebSocket の exclamation_added だけで呼ぶ", async () => {
  const { connection, respond, ids, addedIds } = setup();
  await respond(0, ["listed-1", "listed-2"]);
  expect(ids()).toEqual(["listed-1", "listed-2"]);
  expect(addedIds()).toEqual([]);

  connection.onMessage({ type: "exclamation_added", exclamation: exclamation("live-1") });
  expect(ids()).toEqual(["listed-1", "listed-2", "live-1"]);
  expect(addedIds()).toEqual(["live-1"]);
});

test("一覧を取ると、件数と自分が付けた種類が一覧のものになる", async () => {
  const { respond, reactions } = setup();
  await respond(0, ["a"], {
    reactions: [{ exclamationId: "a", counts: { wa: 2 } }],
    myReactions: [{ exclamationId: "a", kinds: ["wa"] }],
  });
  expect(countsOf(reactions(), "a")).toEqual({ wa: 2 });
  expect(mineOf(reactions(), "a").has("wa")).toBe(true);
});

test("件数が変わったメッセージが届くと、そのコメントの件数を置き換える", async () => {
  const { connection, respond, reactions } = setup();
  await respond(0, ["a"], {
    reactions: [{ exclamationId: "a", counts: { wa: 2 } }],
    myReactions: [],
  });
  connection.onMessage({
    type: "exclamation_reactions_changed",
    exclamationId: "a",
    counts: { wa: 2, atsui: 1 },
  });
  expect(countsOf(reactions(), "a")).toEqual({ wa: 2, atsui: 1 });
});

test("止めたあとは、件数が変わったメッセージも一覧の件数も使わない", async () => {
  const { connection, stop, respond, reactions } = setup();
  stop();
  await respond(0, ["a"], {
    reactions: [{ exclamationId: "a", counts: { wa: 2 } }],
    myReactions: [],
  });
  connection.onMessage({
    type: "exclamation_reactions_changed",
    exclamationId: "a",
    counts: { wa: 3 },
  });
  expect(countsOf(reactions(), "a")).toEqual({});
});
