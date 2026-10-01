import type { MetadataRoute } from "next";
import { getInstanceMode } from "@/lib/instance-mode";
import { getSiteUrl } from "@/lib/site-url";

// Per-deployment (APP_URL/INSTANCE_MODE are runtime env), never prerendered.
export const dynamic = "force-dynamic";

/** Fetchers that only visit a URL a person handed their AI assistant (e.g.
 * "make a video from this invite"), never crawl, train on or index it. */
const USER_TRIGGERED_AGENTS = ["Claude-User", "ChatGPT-User", "Perplexity-User"];

const PRIVATE_PATHS = ["/dashboard", "/api", "/onboarding", "/login"];

export default function robots(): MetadataRoute.Robots {
  // A couple's wedding instance is private end to end — nothing to crawl or
  // index (invitation pages also carry a noindex meta tag). Only an
  // assistant fetching a link someone gave it may read the invitations.
  if (getInstanceMode() === "couple") {
    return {
      rules: [
        { userAgent: "*", disallow: "/" },
        { userAgent: USER_TRIGGERED_AGENTS, allow: "/", disallow: PRIVATE_PATHS },
      ],
    };
  }

  const base = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/demo", "/demos", "/templates"],
        // The brand site has no owner/guest surface (src/proxy.ts 404s it),
        // but keep crawlers off those paths explicitly anyway.
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
