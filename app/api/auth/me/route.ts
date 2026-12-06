// GET /api/auth/me -> 200 { user } or 401.
import { requireUser } from "@/lib/auth";
import { route } from "@/lib/http";

export const GET = route(async () => {
  const user = await requireUser();
  return Response.json({ user });
});
