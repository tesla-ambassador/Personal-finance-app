// POST /api/auth/logout -> 204. Deletes the session row and the cookie.
import { destroySession } from "@/lib/auth";
import { route } from "@/lib/http";

export const POST = route(async () => {
  await destroySession();
  return new Response(null, { status: 204 });
});
