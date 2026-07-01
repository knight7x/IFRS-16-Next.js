import { pgTable, serial, text, timestamp, json, varchar } from "drizzle-orm/pg-core";

export const calculations = pgTable("calculations", {
  id: serial("id").primaryKey(),
  userId: text("user_id"), // from Clerk
  entityName: varchar("entity_name", { length: 255 }),
  calcType: varchar("calc_type", { length: 50 }).notNull(), // 'lessee', 'lessor', 'saleandleaseback'
  currency: varchar("currency", { length: 100 }),
  inputs: json("inputs").notNull(),
  results: json("results"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
