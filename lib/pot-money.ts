// lib/pot-money.ts: moving money between the current balance and a pot.
import { withTransaction } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { getCurrentBalanceCents } from "@/lib/queries";

export async function movePotMoney(
  userId: number,
  potId: number,
  amountCents: number,
  direction: "deposit" | "withdraw",
) {
  return withTransaction(async (client) => {
    // Lock this user's account row until COMMIT. If two deposits arrive at the same moment,
    // the second waits here, then sees the balance *after* the first one. Without the lock,
    // both could check the same balance and together spend more than the user has.
    await client.query("SELECT 1 FROM account WHERE user_id = $1 FOR UPDATE", [userId]);

    const { rows } = await client.query(
      "SELECT target_cents, total_cents FROM pots WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [potId, userId],
    );
    const pot = rows[0];
    if (!pot) throw new HttpError(404, "Pot not found.");

    if (direction === "deposit") {
      const balance = await getCurrentBalanceCents(userId, client);
      if (amountCents > balance) throw new HttpError(400, "Not enough money in your balance.");
      if (pot.total_cents + amountCents > pot.target_cents) {
        throw new HttpError(400, "That would put the pot over its target.");
      }
    } else if (amountCents > pot.total_cents) {
      throw new HttpError(400, "The pot doesn't have that much in it.");
    }

    const change = direction === "deposit" ? amountCents : -amountCents;
    const updated = await client.query(
      `UPDATE pots SET total_cents = total_cents + $1 WHERE id = $2
       RETURNING id, name, target_cents AS "targetCents", total_cents AS "totalCents", theme`,
      [change, potId],
    );
    return updated.rows[0];
  });
}
