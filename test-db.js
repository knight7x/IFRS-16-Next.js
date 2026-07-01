const { neon } = require('@neondatabase/serverless');
const sql = neon("postgresql://neondb_owner:npg_1OeDpfNmPoi8@ep-broad-mode-atjr51g4.c-9.us-east-1.aws.neon.tech/neondb?sslmode=require");
async function main() {
  await sql`UPDATE calculations SET user_id = 'anonymous' WHERE user_id IS NULL`;
  const res = await sql`SELECT id, user_id, entity_name, calc_type, created_at FROM calculations ORDER BY created_at DESC LIMIT 5`;
  console.log(res);
}
main().catch(console.error);
