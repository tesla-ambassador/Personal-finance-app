// POST /api/auth/signup  { name, email, password } -> 201 { user }, and logs the new user in.
import { db, withTransaction } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { HttpError, jsonBody, route } from "@/lib/http";
import { signupSchema } from "@/lib/validation";

export const POST = route(async (request: Request) => {
  await rateLimit(`rl:signup:${clientIp(request)}`, 5, 60);
  const { name, email, password } = signupSchema.parse(await jsonBody(request));

  const existing = await db.query("SELECT 1 FROM users WHERE email = $1", [email]);
  if (existing.rowCount) throw new HttpError(409, "An account with that email already exists.");

  const passwordHash = await hashPassword(password);
  const user = await withTransaction(async (client) => {
    const { rows } = await client.query(
      "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email",
      [name, email, passwordHash],
    );
    // Every user starts with an account row; a new user's opening balance is $0.
    await client.query("INSERT INTO account (user_id, opening_balance_cents) VALUES ($1, 0)", [
      rows[0].id,
    ]);
    return rows[0];
  });

  await createSession(user.id);
  return Response.json({ user }, { status: 201 });
});
