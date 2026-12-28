import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

/** `admin`: one of us is acting as this customer (src/lib/admin-acting.ts). */
export type Session = { user: { id: string; phone: string; name: string | null }; admin?: object };

type SessionResult =
  | { session: Session; response?: undefined }
  | { session?: undefined; response: NextResponse };

/**
 * The "if (!session) return 401 Unauthorized" guard repeated at the top of
 * most authenticated API routes.
 */
export async function requireSession(): Promise<SessionResult> {
  const session = await getSession();
  if (!session) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { session };
}

/**
 * The ownership half of requireOwnedEntity, for routes that need a request
 * validation step (e.g. a required body field) sandwiched between the
 * session check and the entity fetch.
 */
export function checkOwnership(ownerId: string | undefined, session: Session): NextResponse | null {
  if (ownerId !== session.user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

type OwnedEntityResult<T> =
  | { session: Session; entity: T; response?: undefined }
  | { session?: undefined; entity?: undefined; response: NextResponse };

/**
 * The "check session -> fetch entity -> compare userId" sequence repeated
 * across API routes that mutate an owner-scoped entity. A missing entity and
 * a wrong-owner entity both collapse into the same 401, so a non-owner can't
 * use this to probe which IDs exist.
 */
export async function requireOwnedEntity<T>(
  fetchEntity: () => Promise<T | null>,
  getOwnerId: (entity: T) => string
): Promise<OwnedEntityResult<T>> {
  const { session, response } = await requireSession();
  if (response) return { response };

  const entity = await fetchEntity();
  if (!entity || getOwnerId(entity) !== session.user.id) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { session, entity };
}
