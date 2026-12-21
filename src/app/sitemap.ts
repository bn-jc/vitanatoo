import type { MetadataRoute } from "next";
import { getInstanceMode } from "@/lib/instance-mode";
import { getSiteUrl } from "@/lib/site-url";

// Per-deployment (APP_URL/INSTANCE_MODE are runtime env), never prerendered.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  // Couple instances aren't indexed at all (see robots.ts).
  if (getInstanceMode() === "couple") return [];

  const base = getSiteUrl();
  const now = new Date();

  return [
    { url: base, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/templates`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/demos`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/demo-mpingo`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];
}
