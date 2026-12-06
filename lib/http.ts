// lib/http.ts: one place that turns errors into HTTP responses, so every route behaves the same way.
import { ZodError } from "zod";

/** Throw this anywhere in a route to send a specific status code and message. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Postgres error codes we expect from our own constraints.
const PG_UNIQUE_VIOLATION = "23505"; // e.g. a second pot with the same theme
const PG_CHECK_VIOLATION = "23514"; // e.g. a negative target

function toResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const message = error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
    return Response.json({ error: message }, { status: 400 });
  }
  const { code, constraint } = (error ?? {}) as { code?: string; constraint?: string };
  if (code === PG_UNIQUE_VIOLATION) {
    // Postgres names the constraint that failed, e.g. "pots_user_id_theme_key".
    const message = constraint?.endsWith("theme_key")
      ? "That theme is already in use."
      : constraint?.endsWith("category_key")
        ? "You already have a budget for that category."
        : "That already exists.";
    return Response.json({ error: message }, { status: 409 });
  }
  if (code === PG_CHECK_VIOLATION) {
    return Response.json({ error: "That value isn't allowed." }, { status: 400 });
  }
  console.error(error);
  return Response.json({ error: "Something went wrong." }, { status: 500 });
}

/**
 * Wraps a route handler: anything it throws becomes a JSON error response.
 *   export const GET = route(async (request) => { ... });
 */
export function route<Args extends unknown[]>(
  handler: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args: Args) => {
    try {
      return await handler(...args);
    } catch (error) {
      return toResponse(error);
    }
  };
}

/** Reads `[id]` from a dynamic route and checks it's a positive whole number. */
export async function idParam(context: { params: Promise<{ id: string }> }): Promise<number> {
  const { id } = await context.params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(404, "Not found.");
  return n;
}

/** Parses the JSON body; a missing or broken body is a 400, not a crash. */
export async function jsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Request body must be JSON.");
  }
}
