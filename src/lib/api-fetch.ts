/**
 * Small fetch() helpers shared by the client-side data API
 * (src/lib/invitations.ts): each wraps one of the few shapes every wrapper
 * there used to spell out by hand.
 */

/** A JSON request: `method`, the body serialised, Content-Type set. */
export function jsonRequest(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

function send(url: string, init?: RequestInit): Promise<Response> {
  return init ? fetch(url, init) : fetch(url);
}

/** The server's `{ error }` message from a failed response, else `fallback`. */
export async function errorMessage(res: Response, fallback: string): Promise<string> {
  const data = await res.json().catch(() => ({}));
  return data.error || fallback;
}

/** The response's JSON, or `fallback` when the request fails in any way. */
export async function fetchJsonOr<T>(url: string, fallback: T, init?: RequestInit): Promise<T> {
  try {
    const res = await send(url, init);
    if (!res.ok) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

/** Whether the request succeeded; false on a network error too. */
export async function fetchOk(url: string, init?: RequestInit): Promise<boolean> {
  try {
    const res = await send(url, init);
    return res.ok;
  } catch {
    return false;
  }
}

/** The response's JSON; throws with the server's message (else `fallback(status)`) when it fails. */
export async function fetchJsonOrThrow<T>(url: string, init: RequestInit | undefined, fallback: (status: number) => string): Promise<T> {
  const res = await send(url, init);
  if (!res.ok) throw new Error(await errorMessage(res, fallback(res.status)));
  return await res.json();
}

/**
 * For actions whose caller shows the server's reason: `onOk(body)` when it
 * succeeds, `{ error }` (the server's message, else `fallback`) when it
 * doesn't or the network fails.
 */
export async function fetchResult<B, T>(url: string, init: RequestInit | undefined, fallback: string, onOk: (body: B) => T): Promise<T | { error: string }> {
  try {
    const res = await send(url, init);
    const body = await res.json().catch(() => ({}));
    return res.ok ? onOk(body) : { error: (body as { error?: string }).error || fallback };
  } catch {
    return { error: fallback };
  }
}
