import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import type { ExclamationKindId } from "@shared/exclamation-kinds";

export const presentations = sqliteTable(
  "presentations",
  {
    id: text("id").notNull(),
    joinCode: text("join_code").notNull().unique(),
    presenterTokenHash: text("presenter_token_hash").notNull().unique(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    // 初めは元の PDF のファイル名から .pdf を外したもの
    presentationName: text("presentation_name").notNull(),
    presenterName: text("presenter_name").notNull().default(""),
    pageCount: integer("page_count").notNull(),
    // スライド番号をキーにした台本
    scripts: text("scripts", { mode: "json" })
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    // 画像がそろうまでは NULL で、その発表はどのルートからも引けない
    slidesCompletedAt: integer("slides_completed_at", { mode: "timestamp_ms" }),
    // PDF と画像の R2 のキーと画像の URL に入れるバージョンで、取り込むたびに替わる
    slidesVersion: text("slides_version").notNull(),
    // PDF を入れ直している間だけ値を持ち、画像がそろったら slides_version と page_count に移す
    pendingSlidesVersion: text("pending_slides_version"),
    pendingPageCount: integer("pending_page_count"),
  },
  (table) => [primaryKey({ columns: [table.id] })],
);

export const exclamations = sqliteTable(
  "exclamations",
  {
    id: text("id").notNull(),
    presentationId: text("presentation_id").notNull(),
    slideNumber: integer("slide_number").notNull(),
    positionX: real("position_x").notNull(),
    positionY: real("position_y").notNull(),
    kind: text("kind").$type<ExclamationKindId>().notNull(),
    text: text("text"),
    username: text("username"),
    sentAt: integer("sent_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    index("exclamations_presentation_id_sent_at_idx").on(table.presentationId, table.sentAt),
  ],
);

// 「！」の文章から取り出した言葉。同じ反応の言葉は、発表の中で1行にまとめる
export const words = sqliteTable(
  "words",
  {
    id: text("id").notNull(),
    presentationId: text("presentation_id").notNull(),
    // 最初に取り出したときの表記。全角と半角は揃えてある
    text: text("text").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    uniqueIndex("words_presentation_id_text_idx").on(table.presentationId, table.text),
  ],
);

// 「！」と、その文章から取り出した言葉の対応。1つの「！」と1つの言葉は1行だけ
export const exclamationWords = sqliteTable(
  "exclamation_words",
  {
    exclamationId: text("exclamation_id").notNull(),
    wordId: text("word_id").notNull(),
    presentationId: text("presentation_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.exclamationId, table.wordId] }),
    index("exclamation_words_presentation_id_idx").on(table.presentationId),
  ],
);
