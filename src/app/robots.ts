import type { MetadataRoute } from "next";
import { getInstanceMode } from "@/lib/instance-mode";
import { getSiteUrl } from "@/lib/site-url";

// Per-deployment (APP_URL/INSTANCE_MODE are runtime env), never prerendered.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  // A couple's wedding instance is private end to end — nothing to index.
  if (getInstanceMode() === "couple") {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  const base = getSiteUrl();
  // The shared app: only the brand pages are for search engines; customers'
  // invitations and the app are not (the invitations also carry noindex).
  if (getInstanceMode() === "platform") {
    return {
      rules: [{ userAgent: "*", allow: ["/$", "/demo", "/demos", "/templates", "/terms", "/criar-conta", "/criar-convite"], disallow: "/" }],
      sitemap: `${base}/sitemap.xml`,
    };
  }
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/demo", "/demos", "/templates"],
        // The brand site has no owner/guest surface (src/proxy.ts 404s it),
        // but keep crawlers off those paths explicitly anyway.
        disallow: ["/dashboard", "/api", "/onboarding", "/login"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
