import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

/** Requires a logged-in session, or returns a 401 to send back immediately. */
export async function requireSession(): Promise<
  { session: Session } | { error: NextResponse }
> {
  const session = await getSession();
  if (!session) return { error: unauthorized() };
  return { session };
}

/**
 * Requires a logged-in session AND that the session's user owns the entity
 * returned by `fetchEntity`. Collapses the "check session -> fetch entity ->
 * compare ownerId" check repeated across API routes into one call.
 */
export async function requireOwnedEntity<T>(
  fetchEntity: () => Promise<T | null>,
  getOwnerId: (entity: T) => string
): Promise<{ session: Session; entity: T } | { error: NextResponse }> {
  const session = await getSession();
  if (!session) return { error: unauthorized() };

  const entity = await fetchEntity();
  if (!entity || getOwnerId(entity) !== session.user.id) {
    return { error: unauthorized() };
  }

  return { session, entity };
}
