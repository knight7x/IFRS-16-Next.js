import { pgTable, serial, text, timestamp, json, varchar, uuid } from "drizzle-orm/pg-core";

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

export const communityPosts = pgTable("communityPosts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("userId").notNull(),
  userName: text("userName").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const communityReplies = pgTable("communityReplies", {
  id: uuid("id").primaryKey().defaultRandom(),
  postId: uuid("postId")
    .notNull()
    .references(() => communityPosts.id, { onDelete: "cascade" }),
  userId: text("userId").notNull(),
  userName: text("userName").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
