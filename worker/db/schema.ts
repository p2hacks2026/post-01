import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const presentations = sqliteTable(
  "presentations",
  {
    id: text("id").notNull(),
    joinCode: text("join_code").notNull().unique(),
    presenterTokenHash: text("presenter_token_hash").notNull().unique(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.id] })],
);
