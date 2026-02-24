require('dotenv').config();
const { defineConfig } = require('drizzle-kit');

module.exports = defineConfig({
  out: './drizzle',
  schema: './config/schema.js',
  out: "./drizzle",
  dialect: 'postgresql',
  driver: "pg",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
