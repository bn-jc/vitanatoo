import posthog from "posthog-js";
import type { CapturedNetworkRequest, CaptureResult } from "posthog-js";
import type { SignupField } from "@/lib/signup";
import type { SignupProblemReason } from "@/lib/signup-problems";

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
 * Drops the error Instagram's in-app browser causes on our pages: it adds its
 * own autofill script, which calls a handler that isn't there. Nothing of ours
 * uses that name and guests notice nothing. Only that one error: anything else
 * must still reach PostHog.
 */
export function dropInAppBrowserErrors(event: CaptureResult | null): CaptureResult | null {
  if (event?.event !== "$exception") return event;
  const list: unknown = event.properties.$exception_list;
  if (!Array.isArray(list) || list.length === 0) return event;
  const allTheirs = list.every(
    (e) => typeof e?.value === "string" && e.value.includes("_AutofillCallbackHandler")
  );
  return allTheirs ? null : event;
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
    // Said outright, since by default it follows capture_pageview: how long a page was open and how far it was scrolled.
    capture_pageleave: true,
    capture_exceptions: true,
    before_send: dropInAppBrowserErrors,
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

/** Which "talk to us" button on the brand site was clicked. */
export type SalesContactPlacement = "nav" | "hero" | "demo" | "demos" | "templates" | "terms" | "closing" | "sticky" | "footer" | "plan" | "pricing" | "signup" | "login";

/**
 * Tracks a click on one of the brand site's sales CTAs (the WhatsApp/email
 * links built by buildSalesContactUrl) — the last step of the marketing
 * funnel: visit → demo opened → sales_contact_clicked.
 */
export function trackSalesContact(placement: SalesContactPlacement, extra?: Record<string, unknown>) {
  if (!posthog.__loaded) return;
  posthog.capture("sales_contact_clicked", { placement, ...extra });
}

/** How far someone gets in starting an invitation, in order ("invitation_made": before having an account, at /criar-convite). */
export type OnboardingStep = "details_done" | "invitation_made" | "code_sent" | "account_created" | "invitation_created" | "cover_photo_added";

/**
 * Tracks a step of starting an invitation, so the owner of the brand site can
 * see where people stop. Never with names, phones or dates: only what kind of
 * event and which template.
 */
export function trackOnboarding(step: OnboardingStep, extra?: { type?: "wedding" | "birthday"; templateId?: string; allTemplates?: boolean; visitor?: boolean }) {
  if (!posthog.__loaded) return;
  posthog.capture("onboarding_step", { step, ...extra });
}

/**
 * Tracks what stops someone on the sign-up form: which field and a fixed
 * reason (src/lib/signup-problems.ts), never what they typed. `typing`: they
 * paused with it wrong (perhaps just unfinished); `submit`: they asked for
 * the code; `code`: they typed the code.
 */
export function trackSignupProblem(field: SignupField | "code", reason: SignupProblemReason, when: "typing" | "submit" | "code") {
  if (!posthog.__loaded) return;
  posthog.capture("signup_problem", { field, reason, when });
}

/** Tracks a page being looked at (PageProgress). Sent at once: whoever came from an ad may close it any moment. */
export function trackPageProgress(page: "landing", kind: "seconds" | "scroll", mark: number) {
  if (!posthog.__loaded) return;
  posthog.capture("page_progress", { page, kind, mark }, { send_instantly: true });
}

/** What an owner does with a feature suggested on their dashboard (IdeasCard): only which one, never whose. */
export function trackIdea(idea: string, action: "turned_on" | "opened" | "plans" | "dismissed") {
  if (!posthog.__loaded) return;
  posthog.capture("dashboard_idea", { idea, action });
}

export { posthog };
