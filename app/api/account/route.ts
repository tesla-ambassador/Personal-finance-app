// GET /api/account -> { openingCents, currentCents }
// PUT /api/account { currentBalanceCents } -> { openingCents, currentCents }
//
// The current balance is never stored: it's always opening balance + transactions - pots
// (see getCurrentBalanceCents). So "set my balance to X" really means "change the opening
// balance by however much it takes for the total to come out at X".
import { db, withTransaction } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cacheKeys, invalidate } from "@/lib/cache";
import { HttpError, jsonBody, route } from "@/lib/http";
import { getCurrentBalanceCents } from "@/lib/queries";
import { rateLimit } from "@/lib/rate-limit";
import { accountSchema } from "@/lib/validation";

export const GET = route(async () => {
  const user = await requireUser();
  const { rows } = await db.query("SELECT opening_balance_cents FROM account WHERE user_id = $1", [
    user.id,
  ]);
  if (!rows[0]) throw new HttpError(404, "Account not found.");
  return Response.json({
    openingCents: rows[0].opening_balance_cents,
    currentCents: await getCurrentBalanceCents(user.id),
  });
});

export const PUT = route(async (request: Request) => {
  const user = await requireUser();
  await rateLimit(`rl:write:${user.id}`, 60, 60);
  const { currentBalanceCents } = accountSchema.parse(await jsonBody(request));

  const result = await withTransaction(async (client) => {
    // Same lock as a pot deposit (lib/pot-money.ts): while we read the balance and adjust it,
    // no deposit or other balance change for this user can slip in between.
    const { rows } = await client.query(
      "SELECT opening_balance_cents FROM account WHERE user_id = $1 FOR UPDATE",
      [user.id],
    );
    if (!rows[0]) throw new HttpError(404, "Account not found.");

    const currentCents = await getCurrentBalanceCents(user.id, client);
    const openingCents = rows[0].opening_balance_cents + (currentBalanceCents - currentCents);
    await client.query("UPDATE account SET opening_balance_cents = $1 WHERE user_id = $2", [
      openingCents,
      user.id,
    ]);
    return { openingCents, currentCents: currentBalanceCents };
  });

  await invalidate(cacheKeys.overview(user.id));
  return Response.json(result);
});
