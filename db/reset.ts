// db/reset.ts: drops every table, recreates them from schema.sql, then seeds the demo user.
// `npm run db:reset`. Deletes all data, so it's for local development only.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import pg from "pg";
import { seed } from "./seed";

async function main() {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
    await client.query(await readFile(join(__dirname, "schema.sql"), "utf8"));
    console.log("Schema created.");
  } finally {
    await client.end();
  }
  await seed();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
