// lib/db.ts: one shared connection pool for the whole app
import { Pool, type PoolClient } from "pg";

// In dev, Next reloads files on every save. Keeping the pool on globalThis
// stops each reload from opening a new set of connections.
const globalForDb = globalThis as unknown as { pool?: Pool };

export const db =
  globalForDb.pool ?? new Pool({ connectionString: process.env.DATABASE_URL });

if (process.env.NODE_ENV !== "production") globalForDb.pool = db;

/**
 * Runs `work` inside a database transaction on one connection: either every query in it is
 * saved (COMMIT) or none are (ROLLBACK). Use it whenever one action changes several rows.
 */
export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release(); // give the connection back to the pool
  }
}
