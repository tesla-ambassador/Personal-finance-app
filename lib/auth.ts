// lib/auth.ts: sessions. Logging in creates a random token; the browser keeps it in an
// httpOnly cookie and the database keeps its SHA-256 hash. Every API request looks it up.
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";

export const SESSION_COOKIE = "session";
const SESSION_DAYS = 30;

export type User = { id: number; email: string; name: string };

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export async function createSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [sha256(token), userId, expiresAt],
  );
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // JavaScript in the page can't read it, so an XSS bug can't steal it
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax", // not sent on cross-site POSTs, which blocks CSRF
    path: "/",
    expires: expiresAt,
  });
}

/** The logged-in user, or null. */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const { rows } = await db.query(
    `SELECT u.id, u.email, u.name
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
  return rows[0] ?? null;
}

/** Use at the top of every protected route: returns the user or sends a 401. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Please log in.");
  return user;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.query("DELETE FROM sessions WHERE token_hash = $1", [sha256(token)]);
  store.delete(SESSION_COOKIE);
}
