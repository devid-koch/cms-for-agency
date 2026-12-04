require('dotenv').config();
const { Client } = require('pg');
const { initDb, pool, getPgConfig } = require('./db');

async function main() {
  const rawUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/agency_crm';
  const url = new URL(rawUrl);
  const targetDb = url.pathname.replace(/^\//, '') || 'agency_crm';
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1';

  // For local PostgreSQL, ensure the target database exists.
  // Managed cloud databases (e.g. Supabase, Neon, Render) already provide the target DB.
  if (isLocal) {
    const adminUrl = new URL(rawUrl);
    adminUrl.pathname = '/postgres';
    const client = new Client(getPgConfig(adminUrl.toString()));
    await client.connect();
    const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [targetDb]);
    if (exists.rowCount === 0) {
      await client.query(`CREATE DATABASE "${targetDb.replace(/"/g, '')}"`);
      console.log(`Created database "${targetDb}".`);
    } else {
      console.log(`Database "${targetDb}" already exists.`);
    }
    await client.end();
  }

  await initDb();
  await pool.end();
  console.log('Schema initialized and seeded successfully.');
}

main().catch((err) => {
  console.error('Database setup failed:', err.message);
  process.exit(1);
});
