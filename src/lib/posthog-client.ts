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

/** Runtime PostHog settings, read on the server by getPostHogConfig()
 * (src/lib/posthog-config.ts) and handed down by the root layout. */
export interface PostHogClientConfig {
  key: string | null;
  host: string;
}

/**
 * Client-side PostHog init — session recording, console logs, and network
 * capture. Optional: no-ops (posthog-js just never initializes) when no key
 * is configured, same bypass pattern as sendEmail()/sendWhatsApp(). The key
 * arrives as an argument (read per request on the server), not from a
 * build-time NEXT_PUBLIC_ var, so every couple's instance of the same image
 * can report to its own PostHog project.
 */
export function initPostHog(config: PostHogClientConfig) {
  const { key, host } = config;
  if (!key || posthog.__loaded) return;

  posthog.init(key, {
    api_host: "/ingest",
    ui_host: host,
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

/** Per-page context attached to every invite_feature_used event below, so the
 * owner can see which guest (by name, not a PostHog person/identify — see
 * initPostHog's person_profiles setting) did what on which invitation. */
export interface InviteTrackingContext {
  eventSlug?: string | null;
  guestSlug?: string | null;
  guestName?: string | null;
}

/**
 * Tracks a named interaction with an invite feature (music, lyrics, theme,
 * seating, nav, ...). One event with `feature`/`action` properties rather
 * than a new event name per interaction, so a single PostHog breakdown
 * answers "who interacted with which feature".
 */
export function trackInviteFeature(
  feature: string,
  action: string,
  context?: InviteTrackingContext,
  extra?: Record<string, unknown>
) {
  if (!posthog.__loaded) return;
  posthog.capture("invite_feature_used", { feature, action, ...context, ...extra });
}

export { posthog };
