import { sql } from "drizzle-orm";
import {
  check,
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
    positionX: real("position_x"),
    positionY: real("position_y"),
    kind: text("kind").$type<ExclamationKindId>().notNull(),
    text: text("text"),
    username: text("username"),
    sentAt: integer("sent_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    index("exclamations_presentation_id_sent_at_idx").on(table.presentationId, table.sentAt),
    // 位置は2つの列を揃えて持つ。位置のない「！」は両方が NULL
    check(
      "exclamations_position_pair",
      sql`(${table.positionX} IS NULL) = (${table.positionY} IS NULL)`,
    ),
  ],
);

// 同じ反応の言葉は、発表の中で1行にまとめる
export const words = sqliteTable(
  "words",
  {
    id: text("id").notNull(),
    presentationId: text("presentation_id").notNull(),
    // 最初に取り出したときの表記で、全角と半角は揃えてある
    text: text("text").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    uniqueIndex("words_presentation_id_text_idx").on(table.presentationId, table.text),
  ],
);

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

// 1つのコメントの1つの種類につき、1人1行
export const exclamationReactions = sqliteTable(
  "exclamation_reactions",
  {
    exclamationId: text("exclamation_id").notNull(),
    kind: text("kind").$type<ExclamationKindId>().notNull(),
    audienceId: text("audience_id").notNull(),
    presentationId: text("presentation_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.exclamationId, table.kind, table.audienceId] }),
    index("exclamation_reactions_presentation_id_idx").on(table.presentationId),
  ],
);
