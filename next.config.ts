// trigger rebuild
import type { NextConfig } from "next";
import { networkInterfaces } from "os";

const getLocalIPs = (): string[] => {
  const ips: string[] = ["localhost", "127.0.0.1"];
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    const list = nets[name];
    if (list) {
      for (const net of list) {
        if (net.family === "IPv4" && !net.internal) {
          ips.push(net.address);
        }
      }
    }
  }
  return ips;
};

// PostHog reverse proxy — routes browser requests through our own domain
// (avoids ad blockers stripping session recording/analytics). Derived from
// NEXT_PUBLIC_POSTHOG_HOST so it follows whichever PostHog Cloud region (or
// self-hosted instance) the owner configures; defaults to US Cloud.
const posthogIngestHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
const posthogAssetsHost = posthogIngestHost.replace(".i.posthog.com", "-assets.i.posthog.com");

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["@prisma/client"],
  allowedDevOrigins: getLocalIPs(),
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    webpackBuildWorker: false,
    webpackMemoryOptimizations: true,
    cpus: 1,
    workerThreads: false,
  },
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: `${posthogAssetsHost}/static/:path*` },
      { source: "/ingest/:path*", destination: `${posthogIngestHost}/:path*` },
    ];
  },
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
