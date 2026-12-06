// db/seed.ts: loads data.json into Postgres as a demo user. Safe to run again: it wipes the tables first.
// Run with `npm run db:seed` (or `npm run db:reset` to also recreate the tables).
import pg from "pg";
import data from "../data.json";
import { hashPassword } from "../lib/password";

export const DEMO_EMAIL = "demo@example.com";
export const DEMO_PASSWORD = "demo1234";

const cents = (dollars: number) => Math.round(dollars * 100); // 55.5 -> 5550

export async function seed(connectionString = process.env.DATABASE_URL) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query("BEGIN"); // all-or-nothing: if anything fails, nothing is saved
    await client.query(
      "TRUNCATE users, sessions, account, pots, budgets, transactions, recurring_bill_runs, budget_alerts RESTART IDENTITY",
    );

    const {
      rows: [user],
    } = await client.query(
      "INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3) RETURNING id",
      [DEMO_EMAIL, "Demo User", await hashPassword(DEMO_PASSWORD)],
    );

    for (const pot of data.pots) {
      await client.query(
        "INSERT INTO pots (user_id, name, target_cents, total_cents, theme) VALUES ($1, $2, $3, $4, $5)",
        [user.id, pot.name, cents(pot.target), cents(pot.total), pot.theme],
      );
    }

    for (const budget of data.budgets) {
      await client.query(
        "INSERT INTO budgets (user_id, category, maximum_cents, theme) VALUES ($1, $2, $3, $4)",
        [user.id, budget.category, cents(budget.maximum), budget.theme],
      );
    }

    for (const transaction of data.transactions) {
      await client.query(
        "INSERT INTO transactions (user_id, name, avatar, category, occurred_at, amount_cents, recurring) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [
          user.id,
          transaction.name,
          transaction.avatar,
          transaction.category,
          transaction.date,
          cents(transaction.amount),
          transaction.recurring,
        ],
      );
    }

    await client.query(
      "INSERT INTO account (user_id, opening_balance_cents) VALUES ($1, $2)",
      [user.id, cents(data.balance.opening)],
    );

    await client.query("COMMIT");
    console.log(`Seeded! Log in as ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
}

// Run directly with `npm run db:seed` (but not when imported by db/reset.ts)
if (process.argv[1]?.endsWith("seed.ts")) {
  seed().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
