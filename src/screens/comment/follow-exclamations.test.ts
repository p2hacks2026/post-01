import type { Exclamation, ExclamationList } from "@shared/exclamation";
import { expect, test } from "vitest";
import {
  type ConnectionListener,
  createConnectionListeners,
} from "../../features/sync/connection-listeners";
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

type Pending = { resolve: (list: ExclamationList | null) => void; reject: () => void };

function setup() {
  const connection = createConnectionListeners();
  const loads: Pending[] = [];
  let shown: readonly Exclamation[] = [];
  const added: Exclamation[] = [];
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
    (item) => {
      added.push(item);
    },
  );
  const respond = async (index: number, ids: string[] | null) => {
    loads[index]!.resolve(
      ids && {
        exclamations: ids.map(exclamation),
        exclamationWords: [],
        reactions: [],
        timeOrigin: null,
      },
    );
    await Promise.resolve();
  };
  const ids = () => shown.map((item) => item.id);
  const addedIds = () => added.map((item) => item.id);
  return { connection, loads, stop, respond, ids, addedIds, unlistened: () => unlistened };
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
