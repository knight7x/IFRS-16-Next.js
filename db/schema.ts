import { pgTable, serial, text, timestamp, json, varchar, uuid, integer, jsonb, boolean, unique, primaryKey } from "drizzle-orm/pg-core";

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

// Portfolio records have a separate lifecycle from the ten recent calculations.
export const portfolios = pgTable("lease_portfolios", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  nameKey: text("name_key").notNull(),
  entityName: text("entity_name").notNull(),
  currency: text("currency").notNull(),
}, (p) => [unique("portfolio_owner_name").on(p.userId, p.nameKey)]);

export const portfolioLeases = pgTable("portfolio_leases", {
  id: serial("id").primaryKey(),
  portfolioId: integer("portfolio_id").notNull().references(() => portfolios.id),
  referenceKey: text("reference_key").notNull(),
  mode: text("mode").notNull(),
  archived: boolean("archived").default(false).notNull(),
}, (l) => [unique("portfolio_reference").on(l.portfolioId, l.referenceKey)]);

export const leaseVersions = pgTable("lease_versions", {
  leaseId: integer("lease_id").notNull().references(() => portfolioLeases.id, {onDelete: "cascade"}),
  version: integer("version").notNull(),
  inputs: jsonb("inputs").notNull(),
  note: text("note").notNull(),
  restoredFrom: integer("restored_from"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (v) => [primaryKey({columns: [v.leaseId, v.version]})]);
