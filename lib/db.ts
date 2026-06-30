import { neon } from '@neondatabase/serverless';

let sqlClient: any = null;

export function getDb() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is not defined. Please configure it in your Settings/environment variables.');
  }
  
  if (!sqlClient) {
    sqlClient = neon(databaseUrl);
  }
  return sqlClient;
}

// Function to automatically initialize database tables if they do not exist
export async function initializeTables() {
  const sql = getDb();
  try {
    // Create saved_schedules table
    await sql(`
      CREATE TABLE IF NOT EXISTS saved_schedules (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        calc_type VARCHAR(50) NOT NULL,
        inputs JSONB NOT NULL,
        result JSONB NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create feedback_messages table
    await sql(`
      CREATE TABLE IF NOT EXISTS feedback_messages (
        id SERIAL PRIMARY KEY,
        subject VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    console.log('Database tables verified/created successfully.');
  } catch (error) {
    console.error('Error initializing database tables:', error);
    throw error;
  }
}
