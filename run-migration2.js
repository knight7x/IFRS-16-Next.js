const { neon } = require('@neondatabase/serverless');
const sql = neon(process.env.DATABASE_URL);

async function main() {
  await sql`DROP TABLE IF EXISTS "communityReplies" CASCADE`;
  await sql`DROP TABLE IF EXISTS "communityPosts" CASCADE`;

  await sql`CREATE TABLE "communityPosts" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "userId" text NOT NULL,
    "userName" text NOT NULL,
    "title" text NOT NULL,
    "content" text NOT NULL,
    "createdAt" timestamp DEFAULT now() NOT NULL
  )`;

  await sql`CREATE TABLE "communityReplies" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "postId" uuid NOT NULL,
    "userId" text NOT NULL,
    "userName" text NOT NULL,
    "content" text NOT NULL,
    "createdAt" timestamp DEFAULT now() NOT NULL
  )`;

  await sql`
    ALTER TABLE "communityReplies" 
    ADD CONSTRAINT "communityReplies_postId_communityPosts_id_fk" 
    FOREIGN KEY ("postId") REFERENCES "public"."communityPosts"("id") ON DELETE cascade ON UPDATE no action;
  `;
  console.log("Tables created successfully");
}

main().catch(console.error);
