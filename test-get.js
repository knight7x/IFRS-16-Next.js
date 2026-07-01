require('dotenv').config({ path: '.env.local' });
const { neon } = require('@neondatabase/serverless');
const { drizzle } = require('drizzle-orm/neon-http');
const { pgTable, serial, text, varchar, json, timestamp } = require('drizzle-orm/pg-core');
const { eq, desc } = require('drizzle-orm');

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
  const data = await db
    .select()
    .from(calculations)
    .where(eq(calculations.userId, "anonymous"))
    .orderBy(desc(calculations.createdAt))
    .limit(10);
  console.log('Found', data.length, 'calculations for anonymous');
}
main().catch(console.error);
