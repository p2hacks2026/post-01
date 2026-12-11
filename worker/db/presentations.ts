import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { generateJoinCode, normalizeJoinCode } from "@shared/join-code";
import type { Db } from "./index";
import { presentations } from "./schema";

const TOKEN_BYTES = 16;
const JOIN_CODE_MAX_ATTEMPTS = 5;

const found = {
  id: presentations.id,
  joinCode: presentations.joinCode,
  pageCount: presentations.pageCount,
  slidesVersion: presentations.slidesVersion,
};
const foundWithNames = {
  ...found,
  presentationName: presentations.presentationName,
  presenterName: presentations.presenterName,
};
const foundWithScripts = { ...foundWithNames, scripts: presentations.scripts };
const foundForImport = {
  ...found,
  slidesCompletedAt: presentations.slidesCompletedAt,
  pendingSlidesVersion: presentations.pendingSlidesVersion,
  pendingPageCount: presentations.pendingPageCount,
};
const slidesCompleted = isNotNull(presentations.slidesCompletedAt);

type NewPresentation = {
  id: string;
  presentationName: string;
  pageCount: number;
  slidesVersion: string;
};

export function newPresentationId(): string {
  return randomToken();
}

export function newSlidesVersion(): string {
  return randomToken();
}

export async function createPresentation(
  db: Db,
  { id, presentationName, pageCount, slidesVersion }: NewPresentation,
  newJoinCode: () => string = generateJoinCode,
) {
  const presenterToken = randomToken();
  const presenterTokenHash = await hashPresenterToken(presenterToken);
  const createdAt = new Date();

  for (let attempt = 0; attempt < JOIN_CODE_MAX_ATTEMPTS; attempt++) {
    const joinCode = newJoinCode();
    if (normalizeJoinCode(joinCode) !== joinCode) throw new Error("invalid join code");
    const rows = await db
      .insert(presentations)
      .values({
        id,
        joinCode,
        presenterTokenHash,
        createdAt,
        presentationName,
        pageCount,
        slidesVersion,
      })
      .onConflictDoNothing({ target: presentations.joinCode })
      .returning({ id: presentations.id });
    if (rows.length > 0) return { id, joinCode, presenterToken };
  }
  throw new Error("join code not available");
}

export async function findPresentationByJoinCode(db: Db, input: string) {
  const joinCode = normalizeJoinCode(input);
  if (joinCode === null) return undefined;
  const rows = await db
    .select(found)
    .from(presentations)
    .where(and(eq(presentations.joinCode, joinCode), slidesCompleted));
  return rows[0];
}

export async function findPresentationWithNamesByJoinCode(db: Db, input: string) {
  const joinCode = normalizeJoinCode(input);
  if (joinCode === null) return undefined;
  const rows = await db
    .select(foundWithNames)
    .from(presentations)
    .where(and(eq(presentations.joinCode, joinCode), slidesCompleted));
  return rows[0];
}

export async function findPresentationByPresenterToken(db: Db, presenterToken: string) {
  const presenterTokenHash = await hashPresenterToken(presenterToken);
  const rows = await db
    .select(found)
    .from(presentations)
    .where(and(eq(presentations.presenterTokenHash, presenterTokenHash), slidesCompleted));
  return rows[0];
}

export async function findPresentationWithScriptsByPresenterToken(db: Db, presenterToken: string) {
  const presenterTokenHash = await hashPresenterToken(presenterToken);
  const rows = await db
    .select(foundWithScripts)
    .from(presentations)
    .where(and(eq(presentations.presenterTokenHash, presenterTokenHash), slidesCompleted));
  return rows[0];
}

// 画像を取り込むルートだけが、画像がそろう前の発表も引く
export async function findPresentationForImportByPresenterToken(db: Db, presenterToken: string) {
  const presenterTokenHash = await hashPresenterToken(presenterToken);
  const rows = await db
    .select(foundForImport)
    .from(presentations)
    .where(eq(presentations.presenterTokenHash, presenterTokenHash));
  return rows[0];
}

export async function completeSlides(db: Db, id: string) {
  await db
    .update(presentations)
    .set({ slidesCompletedAt: new Date() })
    .where(and(eq(presentations.id, id), isNull(presentations.slidesCompletedAt)));
}

export async function startReplacingPdf(
  db: Db,
  id: string,
  { slidesVersion, pageCount }: { slidesVersion: string; pageCount: number },
) {
  await db
    .update(presentations)
    .set({ pendingSlidesVersion: slidesVersion, pendingPageCount: pageCount })
    .where(eq(presentations.id, id));
}

// バージョン、ページ数、台本を1文で替え、新しいページ数を超える番号の台本は消す
export async function finishReplacingPdf(db: Db, id: string, pendingSlidesVersion: string) {
  const rows = await db
    .update(presentations)
    .set({
      slidesVersion: sql`${presentations.pendingSlidesVersion}`,
      pageCount: sql`${presentations.pendingPageCount}`,
      scripts: sql`(SELECT json_group_object(key, value) FROM json_each(${presentations.scripts}) WHERE CAST(key AS INTEGER) <= ${presentations.pendingPageCount})`,
      pendingSlidesVersion: null,
      pendingPageCount: null,
    })
    .where(
      and(eq(presentations.id, id), eq(presentations.pendingSlidesVersion, pendingSlidesVersion)),
    )
    .returning({ id: presentations.id });
  return rows.length > 0;
}

export async function saveScript(db: Db, id: string, slideNumber: number, script: string) {
  const path = `$."${slideNumber}"`;
  await db
    .update(presentations)
    .set({ scripts: sql`json_set(${presentations.scripts}, ${path}, ${script})` })
    .where(eq(presentations.id, id));
}

export async function saveNames(
  db: Db,
  id: string,
  names: { presentationName: string; presenterName: string },
) {
  await db.update(presentations).set(names).where(eq(presentations.id, id));
}

export function randomToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)));
}

async function hashPresenterToken(presenterToken: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(presenterToken));
  return toBase64Url(new Uint8Array(digest));
}

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}
