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
  // The PostHog /ingest reverse proxy lives in src/app/ingest/[...path]/route.ts
  // (resolved per request, since each instance may use its own PostHog host).
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
