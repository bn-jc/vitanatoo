import { NextRequest } from "next/server";

export interface TestSessionUser {
  id: string;
  phone: string;
  name: string | null;
  role: string;
}

/**
 * Simulates a logged-in session for the duration of the callback, then
 * restores the previous state. Mirrors src/lib/auth.ts's getSession(),
 * which checks process.env.VITANA_TEST_SESSION BEFORE any cookie logic.
 * Pass `null` to simulate a logged-out request.
 */
export async function withSession<T>(
  session: { user: TestSessionUser } | null,
  fn: () => Promise<T> | T
): Promise<T> {
  const previous = process.env.VITANA_TEST_SESSION;
  if (session === null) {
    delete process.env.VITANA_TEST_SESSION;
  } else {
    process.env.VITANA_TEST_SESSION = JSON.stringify(session);
  }
  try {
    return await fn();
  } finally {
    if (previous === undefined) {
      delete process.env.VITANA_TEST_SESSION;
    } else {
      process.env.VITANA_TEST_SESSION = previous;
    }
  }
}

/** Builds a NextRequest the same way real route handlers receive one. */
export function makeRequest(
  url: string,
  init?: { method?: string; body?: unknown; headers?: Record<string, string> }
): NextRequest {
  return new NextRequest(url, {
    method: init?.method ?? "GET",
    headers: { "content-type": "application/json", ...init?.headers },
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
}

/** Dynamic-route params are `Promise<{...}>` in the Next 15/16 App Router. */
export function makeParams<T extends Record<string, string>>(params: T) {
  return { params: Promise.resolve(params) };
}

/**
 * Gives each test its own rate-limit bucket. src/lib/rate-limit.ts keeps a
 * module-level Map shared across the whole Vitest node-project worker, so
 * reusing the same IP across tests hitting a rate-limited route would cause
 * spurious 429s.
 */
let ipCounter = 0;
export function uniqueIp(): string {
  ipCounter += 1;
  return `10.0.${Math.floor(ipCounter / 254)}.${ipCounter % 254}`;
}
