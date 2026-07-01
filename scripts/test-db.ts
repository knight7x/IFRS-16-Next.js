import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
config({ path: '.env', override: true });

const sql = neon(process.env.DATABASE_URL!);
async function run() {
  console.log("Connecting to:", process.env.DATABASE_URL!.replace(/:[^:@]+@/, ':***@'));
  const res = await sql`SELECT 1`;
  console.log("Success:", res);
}
run().catch(console.error);
