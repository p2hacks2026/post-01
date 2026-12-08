import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const presentations = sqliteTable("presentations", {
  id: text("id").primaryKey(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
