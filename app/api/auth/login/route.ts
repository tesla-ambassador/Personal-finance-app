// POST /api/auth/login  { email, password } -> 200 { user } and sets the session cookie.
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { HttpError, jsonBody, route } from "@/lib/http";
import { loginSchema } from "@/lib/validation";

export const POST = route(async (request: Request) => {
  // 10 attempts a minute per IP slows down password guessing.
  await rateLimit(`rl:login:${clientIp(request)}`, 10, 60);
  const { email, password } = loginSchema.parse(await jsonBody(request));

  const { rows } = await db.query(
    "SELECT id, name, email, password_hash FROM users WHERE email = $1",
    [email],
  );
  const user = rows[0];
  // Same message whether the email or the password is wrong, so the response
  // doesn't reveal which emails have accounts.
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw new HttpError(401, "Incorrect email or password.");
  }

  await createSession(user.id);
  return Response.json({ user: { id: user.id, name: user.name, email: user.email } });
});
