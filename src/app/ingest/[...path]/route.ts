import { NextRequest, NextResponse } from "next/server";
import { getPostHogAssetsHost, getPostHogConfig } from "@/lib/posthog-config";

/**
 * PostHog reverse proxy — routes browser analytics through our own domain
 * (avoids ad blockers stripping session recording/analytics). This used to
 * be a `rewrites()` entry in next.config.ts, but rewrites are frozen into the
 * build, and each couple's instance of the same image may point at a
 * different PostHog host — so it's resolved per request here instead.
 * `/ingest/static/*` goes to the matching `-assets` host, everything else to
 * the ingest host.
 */
async function forward(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { host } = getPostHogConfig();
  const { path } = await params;

  const upstreamHost = path[0] === "static" ? getPostHogAssetsHost(host) : host;
  const upstream = new URL(`${upstreamHost}/${path.map(encodeURIComponent).join("/")}`);
  upstream.search = req.nextUrl.search;

  const headers = new Headers(req.headers);
  // Never forward the owner's session cookie (or any cookie) to PostHog.
  headers.delete("cookie");
  headers.delete("host");
  headers.delete("connection");
  headers.delete("content-length");

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  let res: Response;
  try {
    res = await fetch(upstream, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      redirect: "manual",
    });
  } catch {
    return NextResponse.json({ error: "PostHog unreachable" }, { status: 502 });
  }

  const resHeaders = new Headers(res.headers);
  // fetch() already decoded the body; don't let the browser try again.
  resHeaders.delete("content-encoding");
  resHeaders.delete("content-length");
  resHeaders.delete("transfer-encoding");
  resHeaders.delete("set-cookie");

  return new NextResponse(res.body, { status: res.status, headers: resHeaders });
}

export const GET = forward;
export const POST = forward;
export const OPTIONS = forward;
