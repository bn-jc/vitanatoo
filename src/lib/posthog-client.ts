import posthog from "posthog-js";

/**
 * Client-side PostHog init — session recording, console logs, and network
 * request/response capture. Optional: no-ops (posthog-js just never
 * initializes) when NEXT_PUBLIC_POSTHOG_KEY isn't set, same bypass pattern
 * as sendEmail()/sendWhatsApp(). Must be a NEXT_PUBLIC_ var since it's
 * inlined into the client bundle at build time (see Dockerfile).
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
      // Mask password fields; everything else records as-is so session
      // replay is actually useful for reproducing bugs like upload failures.
      maskAllInputs: false,
      maskInputOptions: { password: true },
    },
    enable_recording_console_log: true,
  });
}

export { posthog };
