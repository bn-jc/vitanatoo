import posthog from "posthog-js";
import type { CapturedNetworkRequest } from "posthog-js";

/**
 * Runs on every captured network request/response before it's sent to
 * PostHog. Headers always get stripped — they carry the session cookie/JWT.
 * Bodies are stripped for every route except /api/upload: that's the one
 * route where seeing the actual response body in replay matters (it's what
 * this integration exists to help debug), and everywhere else may carry
 * things like login passwords or guest PII we don't want leaving the browser.
 */
function redactNetworkRequest(req: CapturedNetworkRequest): CapturedNetworkRequest {
  delete req.requestHeaders;
  delete req.responseHeaders;

  const url = typeof req.name === "string" ? req.name : "";
  if (!url.includes("/api/upload")) {
    delete req.requestBody;
    delete req.responseBody;
  }

  return req;
}

/**
 * Client-side PostHog init — session recording, console logs, and network
 * capture. Optional: no-ops (posthog-js just never initializes) when
 * NEXT_PUBLIC_POSTHOG_KEY isn't set, same bypass pattern as
 * sendEmail()/sendWhatsApp(). Must be a NEXT_PUBLIC_ var since it's inlined
 * into the client bundle at build time (see Dockerfile).
 */
export function initPostHog() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || posthog.__loaded) return;

  posthog.init(key, {
    api_host: "/ingest",
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    person_profiles: "identified_only",
    capture_pageview: false, // captured manually on App Router route changes
    capture_exceptions: true,
    session_recording: {
      recordCrossOriginIframes: false,
      // Mask every input value (names, phone numbers, RSVP messages, gift
      // notes, passwords) — this runs on guest-facing pages too, not just
      // the dashboard, so PII must never show up unmasked in a replay.
      maskAllInputs: true,
      recordBody: true,
      maskCapturedNetworkRequestFn: redactNetworkRequest,
    },
    enable_recording_console_log: true,
  });
}

export { posthog };
