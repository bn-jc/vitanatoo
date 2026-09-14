import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/demo", "/demos"],
        // Real guest invite links and the owner's preview
        // (`/{eventSlug}/{guestSlug}`, `/{eventSlug}/preview`) are private
        // — reachable only via the direct link shared with that guest, or
        // by the owner. `eventSlug` is arbitrary owner-chosen text, so
        // there's no static path prefix to disallow them by; they're kept
        // out of search via a per-page noindex meta tag instead — see
        // src/app/[eventSlug]/[guestSlug]/page.tsx.
        disallow: ["/dashboard", "/api", "/onboarding", "/login"],
      },
    ],
    sitemap: "https://vitana.rsvp/sitemap.xml",
  };
}
