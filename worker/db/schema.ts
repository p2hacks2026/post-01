import { index, integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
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
