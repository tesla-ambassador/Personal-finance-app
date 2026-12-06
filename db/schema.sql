-- db/schema.sql: the whole database. `npm run db:reset` drops everything and recreates it from this file.
-- Tables that others point to (users) come first.

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,              -- scrypt hash + salt, never the password itself
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per logged-in browser. The cookie holds a random token; we only store its SHA-256 hash,
-- so a leaked database can't be used to log in as anyone.
CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);

-- One row per user: the money they had before their first transaction.
CREATE TABLE account (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    opening_balance_cents INTEGER NOT NULL
);

CREATE TABLE pots (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    target_cents INTEGER NOT NULL CHECK (target_cents > 0),
    total_cents INTEGER NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
    theme TEXT NOT NULL,
    UNIQUE (user_id, theme)                   -- themes are unique per user, not across everyone
);

CREATE TABLE budgets (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    maximum_cents INTEGER NOT NULL CHECK (maximum_cents > 0),
    theme TEXT NOT NULL,
    UNIQUE (user_id, category),
    UNIQUE (user_id, theme)
);

CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    avatar TEXT NOT NULL,
    category TEXT NOT NULL,
    amount_cents INTEGER NOT NULL CHECK (amount_cents <> 0),   -- money in > 0, money out < 0
    occurred_at TIMESTAMPTZ NOT NULL,
    recurring BOOLEAN NOT NULL DEFAULT FALSE
);
-- Most queries are "this user's transactions, newest first".
CREATE INDEX transactions_user_occurred_at_idx ON transactions (user_id, occurred_at DESC);

-- The recurring-bills job writes one row per bill per month before paying it.
-- The primary key makes the job safe to run twice: the second insert is ignored.
CREATE TABLE recurring_bill_runs (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bill_name TEXT NOT NULL,
    month DATE NOT NULL,                      -- first day of the month that was paid
    PRIMARY KEY (user_id, bill_name, month)
);

-- Written by the budget-alerts job when spending in a category passes its budget.
CREATE TABLE budget_alerts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    budget_id INTEGER NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
    spent_cents INTEGER NOT NULL,
    maximum_cents INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (budget_id, maximum_cents)         -- one alert per budget limit, not one per check
);
