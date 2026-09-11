import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/invite/demo"],
        // Real couples' invitations are private — reachable only via the
        // direct link they share, never indexed for public search.
        disallow: ["/dashboard", "/api", "/onboarding", "/login", "/invite/"],
      },
    ],
    sitemap: "https://vitana.rsvp/sitemap.xml",
  };
}
