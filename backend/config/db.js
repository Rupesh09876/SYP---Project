// config/db.js
const { drizzle } = require("drizzle-orm/node-postgres");
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL, // From Supabase
  ssl: { rejectUnauthorized: false } // Important for Supabase
});

const db = drizzle(pool);

module.exports = { db };
