// POST /api/pots/:id/withdraw { amountCents } -> { pot }
// Moves money from the pot back into the current balance.
import { requireUser } from "@/lib/auth";
import { cacheKeys, invalidate } from "@/lib/cache";
import { idParam, jsonBody, route } from "@/lib/http";
import { movePotMoney } from "@/lib/pot-money";
import { rateLimit } from "@/lib/rate-limit";
import { moneyMoveSchema } from "@/lib/validation";

export const POST = route(
  async (request: Request, context: { params: Promise<{ id: string }> }) => {
    const user = await requireUser();
    await rateLimit(`rl:write:${user.id}`, 60, 60);
    const id = await idParam(context);
    const { amountCents } = moneyMoveSchema.parse(await jsonBody(request));

    const pot = await movePotMoney(user.id, id, amountCents, "withdraw");
    await invalidate(cacheKeys.overview(user.id));
    return Response.json({ pot });
  },
);
