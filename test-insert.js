require('dotenv').config({ path: '.env.local' });
const { neon } = require('@neondatabase/serverless');
const { drizzle } = require('drizzle-orm/neon-http');
const { pgTable, serial, text, varchar, json, timestamp } = require('drizzle-orm/pg-core');

const sql = neon("postgresql://neondb_owner:npg_1OeDpfNmPoi8@ep-broad-mode-atjr51g4.c-9.us-east-1.aws.neon.tech/neondb?sslmode=require");
const db = drizzle(sql);

const calculations = pgTable("calculations", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  entityName: varchar("entity_name", { length: 255 }),
  calcType: varchar("calc_type", { length: 50 }).notNull(),
  currency: varchar("currency", { length: 100 }),
  inputs: json("inputs").notNull(),
  results: json("results"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

async function main() {
  await db.insert(calculations).values({
    userId: "test-user-id",
    entityName: "Test Insert",
    calcType: "lessee",
    inputs: {},
  });
  const res = await sql`SELECT id, user_id, entity_name FROM calculations ORDER BY created_at DESC LIMIT 1`;
  console.log(res);
}
main().catch(console.error);
